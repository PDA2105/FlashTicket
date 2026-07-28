
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using AutoMapper;
using FlashTicket.Application.Repositories;
using FlashTicket.Application.DTOs.Events;

namespace FlashTicket.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DiTestController : ControllerBase
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IMapper _mapper;

    public DiTestController(IUnitOfWork unitOfWork, IMapper mapper)
    {
        _unitOfWork = unitOfWork;
        _mapper = mapper;
    }

    [HttpGet("events")]
    public async Task<IActionResult> GetEvents(CancellationToken cancellationToken)
    {
        var events = await _unitOfWork.Events.GetAllAsync(cancellationToken);
        var dtos = _mapper.Map<List<EventSummaryResponse>>(events);
        return Ok(new { count = dtos.Count, data = dtos });
    }

    [HttpGet("tickets")]
    public async Task<IActionResult> GetTickets(CancellationToken cancellationToken)
    {
        var tickets = await _unitOfWork.Tickets.GetAllAsync(cancellationToken);
        var dtos = _mapper.Map<List<TicketResponse>>(tickets);
        return Ok(new { count = dtos.Count, data = dtos });
    }
}

