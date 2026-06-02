using Microsoft.AspNetCore.Mvc;
using FlashTicket.Domain.Entities; // Tham chiếu đến tận lớp Domain

namespace FlashTicket.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CheckController : ControllerBase
{
    [HttpGet]
    public IActionResult GetStatus()
    {
        var status = new SystemStatus();
        return Ok(status);
    }
}