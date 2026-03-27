using System.Net.WebSockets;
using System.Text.Json.Serialization;

namespace PrivateChat.Server.Models;

public enum SignalingMessageType
{
    join_room,
    peer_joined,
    offer,
    answer,
    ice_candidate,
    peer_left,
    room_destroyed,
    error,
}

/// <summary>
/// All WebSocket signaling messages are JSON-serialized instances of this class.
/// The server NEVER reads, stores, or logs the Payload field — it is opaque
/// and may contain encrypted SDP or ICE data.
/// </summary>
public class SignalingMessage
{
    [JsonPropertyName("type")]
    [JsonConverter(typeof(JsonStringEnumConverter))]
    public SignalingMessageType Type { get; set; }

    [JsonPropertyName("roomId")]
    public string RoomId { get; set; } = string.Empty;

    [JsonPropertyName("fromPeerId")]
    public string? FromPeerId { get; set; }

    [JsonPropertyName("toPeerId")]
    public string? ToPeerId { get; set; }

    /// <summary>
    /// Opaque payload — forwarded verbatim between peers. Never inspected by server.
    /// </summary>
    [JsonPropertyName("payload")]
    public string? Payload { get; set; }
}
