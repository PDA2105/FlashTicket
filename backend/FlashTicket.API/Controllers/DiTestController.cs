
using Microsoft.AspNetCore.Mvc;
using FlashTicket.Application.Repositories;

namespace FlashTicket.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DiTestController : ControllerBase
{
    private readonly IUnitOfWork _unitOfWork;

    public DiTestController(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    [HttpGet("events")]
    public async Task<IActionResult> GetEvents()
    {
        var events = await _unitOfWork.Events.GetAllAsync();
        return Ok(new { count = events.Count(), data = events });
    }

    [HttpGet("tickets")]
    public async Task<IActionResult> GetTickets()
    {
        var tickets = await _unitOfWork.Tickets.GetAllAsync();
        return Ok(new { count = tickets.Count(), data = tickets });
    }
}
