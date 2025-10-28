using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace FactoryTrack.Api.Hubs;

[Authorize]
public class UpdatesHub : Hub
{
    public Task JoinFactoryGroup(int factoryId) =>
        Groups.AddToGroupAsync(Context.ConnectionId, $"factory-{factoryId}");

    public Task LeaveFactoryGroup(int factoryId) =>
        Groups.RemoveFromGroupAsync(Context.ConnectionId, $"factory-{factoryId}");
}
