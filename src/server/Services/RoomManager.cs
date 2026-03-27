using System.Collections.Concurrent;
using System.Net.WebSockets;
using System.Text;
using System.Text.Json;
using PrivateChat.Server.Models;

namespace PrivateChat.Server.Services;

/// <summary>
/// Manages all in-memory room sessions and WebSocket signaling.
///
/// Security guarantees:
///  - Message Payload fields are forwarded VERBATIM and never logged or stored.
///  - Rooms are destroyed when empty or after INACTIVITY_TIMEOUT of inactivity.
///  - No persistent storage is used.
/// </summary>
public sealed class RoomManager : IDisposable
{
    private readonly ConcurrentDictionary<string, RoomSession> _rooms = new();
    private readonly ILogger<RoomManager> _logger;
    private readonly Timer _cleanupTimer;

    private static readonly TimeSpan InactivityTimeout = TimeSpan.FromMinutes(60);
    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        Converters = { new System.Text.Json.Serialization.JsonStringEnumConverter() },
    };

    public RoomManager(ILogger<RoomManager> logger)
    {
        _logger = logger;
        // Check for inactive rooms every 5 minutes
        _cleanupTimer = new Timer(CleanupInactiveRooms, null, TimeSpan.FromMinutes(5), TimeSpan.FromMinutes(5));
    }

    // ── Room Lifecycle ────────────────────────────────────────────────────────

    public bool CreateRoom(string roomId)
    {
        var session = new RoomSession(roomId);
        return _rooms.TryAdd(roomId, session);
    }

    public bool RoomExists(string roomId) => _rooms.ContainsKey(roomId);

    public object GetStatus(string roomId)
    {
        if (_rooms.TryGetValue(roomId, out var session))
            return new { exists = true, participantCount = session.PeerCount };
        return new { exists = false, participantCount = 0 };
    }

    // ── WebSocket Peer Handling ───────────────────────────────────────────────

    public async Task HandlePeerAsync(
        WebSocket socket,
        string roomId,
        string peerId,
        ILogger logger)
    {
        if (!_rooms.TryGetValue(roomId, out var room))
        {
            await socket.CloseAsync(
                (WebSocketCloseStatus)4004,
                "Room not found",
                CancellationToken.None);
            return;
        }

        if (!room.AddPeer(peerId, socket))
        {
            await socket.CloseAsync(
                (WebSocketCloseStatus)4001,
                "Peer ID already exists in room",
                CancellationToken.None);
            return;
        }

        // Notify existing peers that a new peer joined
        await BroadcastExceptAsync(room, peerId, new SignalingMessage
        {
            Type = SignalingMessageType.peer_joined,
            RoomId = roomId,
            FromPeerId = peerId,
        });

        var buffer = new byte[64 * 1024]; // 64 KB receive buffer

        try
        {
            while (socket.State == WebSocketState.Open)
            {
                var result = await socket.ReceiveAsync(buffer, CancellationToken.None);

                if (result.MessageType == WebSocketMessageType.Close)
                    break;

                if (result.MessageType != WebSocketMessageType.Text)
                    continue;

                var json = Encoding.UTF8.GetString(buffer, 0, result.Count);
                SignalingMessage? msg;
                try
                {
                    msg = JsonSerializer.Deserialize<SignalingMessage>(json, JsonOpts);
                }
                catch
                {
                    // Malformed JSON — ignore
                    continue;
                }

                if (msg is null || msg.RoomId != roomId)
                    continue;

                room.Touch();
                await RouteMessageAsync(room, peerId, msg);
            }
        }
        catch (WebSocketException)
        {
            // Connection dropped — handled in finally
        }
        finally
        {
            room.RemovePeer(peerId);

            // Notify remaining peers
            await BroadcastExceptAsync(room, peerId, new SignalingMessage
            {
                Type = SignalingMessageType.peer_left,
                RoomId = roomId,
                FromPeerId = peerId,
            });

            // Destroy room if empty
            if (room.IsEmpty)
            {
                DestroyRoom(roomId);
            }

            if (socket.State == WebSocketState.Open)
            {
                await socket.CloseAsync(
                    WebSocketCloseStatus.NormalClosure,
                    "Connection closed",
                    CancellationToken.None);
            }
        }
    }

    // ── Message Routing ───────────────────────────────────────────────────────

    private async Task RouteMessageAsync(RoomSession room, string fromPeerId, SignalingMessage msg)
    {
        // Stamp the sender for security (don't trust client-provided fromPeerId)
        msg.FromPeerId = fromPeerId;

        switch (msg.Type)
        {
            case SignalingMessageType.offer:
            case SignalingMessageType.answer:
            case SignalingMessageType.ice_candidate:
                // Direct peer-to-peer signaling: route to specific target or broadcast
                if (!string.IsNullOrEmpty(msg.ToPeerId))
                {
                    var target = room.GetPeerSocket(msg.ToPeerId);
                    if (target is { State: WebSocketState.Open })
                        await SendAsync(target, msg);
                }
                else
                {
                    await BroadcastExceptAsync(room, fromPeerId, msg);
                }
                break;

            case SignalingMessageType.join_room:
                // Already handled at connection time — silently ignore duplicates
                break;

            default:
                // Unknown types are dropped
                break;
        }
    }

    // ── Send Helpers ──────────────────────────────────────────────────────────

    private async Task BroadcastExceptAsync(RoomSession room, string excludePeerId, SignalingMessage msg)
    {
        var peers = room.GetPeers();
        var tasks = peers
            .Where(p => p.PeerId != excludePeerId && p.Socket.State == WebSocketState.Open)
            .Select(p => SendAsync(p.Socket, msg));
        await Task.WhenAll(tasks);
    }

    private static async Task SendAsync(WebSocket socket, SignalingMessage msg)
    {
        if (socket.State != WebSocketState.Open) return;
        var json = JsonSerializer.Serialize(msg, JsonOpts);
        var bytes = Encoding.UTF8.GetBytes(json);
        await socket.SendAsync(bytes, WebSocketMessageType.Text, endOfMessage: true, CancellationToken.None);
    }

    // ── Cleanup ───────────────────────────────────────────────────────────────

    private async void CleanupInactiveRooms(object? _)
    {
        var cutoff = DateTime.UtcNow - InactivityTimeout;
        foreach (var (roomId, session) in _rooms)
        {
            if (session.LastActivityAt < cutoff)
            {
                await NotifyAndDestroyAsync(roomId, session);
            }
        }
    }

    private async Task NotifyAndDestroyAsync(string roomId, RoomSession session)
    {
        var destroyMsg = new SignalingMessage
        {
            Type = SignalingMessageType.room_destroyed,
            RoomId = roomId,
            Payload = "inactivity",
        };

        foreach (var (_, socket) in session.GetPeers())
        {
            if (socket.State == WebSocketState.Open)
            {
                try { await SendAsync(socket, destroyMsg); } catch { /* ignore */ }
                try { await socket.CloseAsync(WebSocketCloseStatus.NormalClosure, "Room expired", CancellationToken.None); } catch { /* ignore */ }
            }
        }

        DestroyRoom(roomId);
    }

    private void DestroyRoom(string roomId)
    {
        _rooms.TryRemove(roomId, out _);
        _logger.LogInformation("Room {RoomId} destroyed", roomId);
    }

    public void Dispose()
    {
        _cleanupTimer.Dispose();
    }
}
