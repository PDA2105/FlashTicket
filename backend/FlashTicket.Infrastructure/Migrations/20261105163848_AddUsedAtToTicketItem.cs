using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FlashTicket.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddUsedAtToTicketItem : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "UsedAt",
                table: "TicketItems",
                type: "datetime2",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "UsedAt",
                table: "TicketItems");
        }
    }
}
