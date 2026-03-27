using PrivateChat.Server.Models;
using PrivateChat.Server.Services;
using System.Net.WebSockets;
using System.Text;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);

// ── Services ───────────────────────────────────────────────────────────────

builder.Services.AddSingleton<RoomManager>();
builder.Services.AddCors(options =>
{
    options.AddPolicy("DevCors", policy =>
    {
        policy
            .WithOrigins("http://localhost:5173", "https://localhost:5173")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var app = builder.Build();

// ── Security Headers ───────────────────────────────────────────────────────

app.Use(async (ctx, next) =>
{
    ctx.Response.Headers["X-Content-Type-Options"] = "nosniff";
    ctx.Response.Headers["X-Frame-Options"] = "DENY";
    ctx.Response.Headers["Referrer-Policy"] = "no-referrer";
    ctx.Response.Headers["Permissions-Policy"] = "camera=(self), microphone=(self), geolocation=()";
    // HSTS: required so browsers always use HTTPS and the URL fragment is never sent over HTTP
    if (!app.Environment.IsDevelopment())
    {
        ctx.Response.Headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains; preload";
    }
    // CSP connect-src scoped to same origin only (not wildcard wss:)
    var host = ctx.Request.Host.Host;
    var wsOrigin = app.Environment.IsDevelopment()
        ? $"ws://localhost:5000 wss://localhost:5000 ws://localhost:5173 wss://localhost:5173"
        : $"wss://{host}";
    ctx.Response.Headers["Content-Security-Policy"] =
        $"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
        $"connect-src 'self' {wsOrigin}; media-src 'self' blob:;";
    await next();
});

// ── Middleware ─────────────────────────────────────────────────────────────

if (app.Environment.IsDevelopment())
{
    app.UseCors("DevCors");
}

app.UseWebSockets(new WebSocketOptions
{
    KeepAliveInterval = TimeSpan.FromSeconds(30),
});

// ── REST Endpoints ─────────────────────────────────────────────────────────

// GET /health — used by Docker healthcheck
app.MapGet("/health", () => Results.Ok(new { status = "healthy" }));

// POST /api/rooms — register a new room
app.MapPost("/api/rooms", (CreateRoomRequest req, RoomManager rooms) =>
{
    if (!IsValidRoomId(req.RoomId))
        return Results.BadRequest("Invalid roomId format.");

    var created = rooms.CreateRoom(req.RoomId);
    if (!created)
        return Results.Conflict("Room already exists.");

    return Results.Ok(new { req.RoomId });
});

// GET /api/rooms/{roomId}/status — check room existence
app.MapGet("/api/rooms/{roomId}/status", (string roomId, RoomManager rooms) =>
{
    var info = rooms.GetStatus(roomId);
    return Results.Ok(info);
});

// ── WebSocket Endpoint ─────────────────────────────────────────────────────

app.Map("/ws", async (HttpContext context, RoomManager rooms, ILogger<Program> logger) =>
{
    if (!context.WebSockets.IsWebSocketRequest)
    {
        context.Response.StatusCode = 400;
        return;
    }

    var roomId = context.Request.Query["roomId"].ToString();
    var peerId = context.Request.Query["peerId"].ToString();

    if (string.IsNullOrWhiteSpace(roomId) || string.IsNullOrWhiteSpace(peerId))
    {
        context.Response.StatusCode = 400;
        await context.Response.WriteAsync("roomId and peerId are required.");
        return;
    }

    // Reject if room does not exist (must be created via POST /api/rooms first)
    if (!rooms.RoomExists(roomId))
    {
        context.Response.StatusCode = 404;
        await context.Response.WriteAsync("Room not found.");
        return;
    }

    var ws = await context.WebSockets.AcceptWebSocketAsync();
    await rooms.HandlePeerAsync(ws, roomId, peerId, logger);
});

app.Run();
return;

// ── Helpers ────────────────────────────────────────────────────────────────

static bool IsValidRoomId(string? roomId)
{
    if (string.IsNullOrWhiteSpace(roomId)) return false;
    // base64url: alphanumeric + - _  length 22 (128 bits)
    if (roomId.Length != 22) return false;
    foreach (var c in roomId)
    {
        if (!char.IsLetterOrDigit(c) && c != '-' && c != '_')
            return false;
    }
    return true;
}

// ── DTO record ────────────────────────────────────────────────────────────

namespace PrivateChat.Server.Models
{
    public record CreateRoomRequest(string RoomId);
}
