using System.Net.WebSockets;

namespace PrivateChat.Server.Models;

/// <summary>
/// In-memory representation of an active room.
/// No message content is ever stored here — only connection state.
/// </summary>
public class RoomSession
{
    public string RoomId { get; }
    public DateTime CreatedAt { get; } = DateTime.UtcNow;
    public DateTime LastActivityAt { get; private set; } = DateTime.UtcNow;

    /// <summary>Thread-safe dictionary of active peers: peerId → WebSocket.</summary>
    private readonly Dictionary<string, WebSocket> _peers = new();
    private readonly object _lock = new();

    public RoomSession(string roomId)
    {
        RoomId = roomId;
    }

    public bool AddPeer(string peerId, WebSocket socket)
    {
        lock (_lock)
        {
            if (_peers.ContainsKey(peerId)) return false;
            _peers[peerId] = socket;
            Touch();
            return true;
        }
    }

    public bool RemovePeer(string peerId)
    {
        lock (_lock)
        {
            Touch();
            return _peers.Remove(peerId);
        }
    }

    public IReadOnlyList<(string PeerId, WebSocket Socket)> GetPeers()
    {
        lock (_lock)
        {
            return _peers.Select(kv => (kv.Key, kv.Value)).ToList();
        }
    }

    public WebSocket? GetPeerSocket(string peerId)
    {
        lock (_lock)
        {
            _peers.TryGetValue(peerId, out var socket);
            return socket;
        }
    }

    public int PeerCount
    {
        get { lock (_lock) { return _peers.Count; } }
    }

    public bool IsEmpty
    {
        get { lock (_lock) { return _peers.Count == 0; } }
    }

    public void Touch()
    {
        LastActivityAt = DateTime.UtcNow;
    }
}
