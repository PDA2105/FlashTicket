using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FlashTicket.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddTicketResaleListings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsListedForResale",
                table: "TicketItems",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateTable(
                name: "TicketResaleListings",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    TicketItemId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    SellerId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    BuyerId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    OriginalPrice = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    ResalePrice = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Note = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()"),
                    SoldAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TicketResaleListings", x => x.Id);
                    table.ForeignKey(
                        name: "FK_TicketResaleListings_TicketItems_TicketItemId",
                        column: x => x.TicketItemId,
                        principalTable: "TicketItems",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_TicketResaleListings_Users_BuyerId",
                        column: x => x.BuyerId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_TicketResaleListings_Users_SellerId",
                        column: x => x.SellerId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_TicketResaleListings_BuyerId",
                table: "TicketResaleListings",
                column: "BuyerId");

            migrationBuilder.CreateIndex(
                name: "IX_TicketResaleListings_SellerId",
                table: "TicketResaleListings",
                column: "SellerId");

            migrationBuilder.CreateIndex(
                name: "IX_TicketResaleListings_Status",
                table: "TicketResaleListings",
                column: "Status");

            migrationBuilder.CreateIndex(
                name: "IX_TicketResaleListings_TicketItemId",
                table: "TicketResaleListings",
                column: "TicketItemId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "TicketResaleListings");

            migrationBuilder.DropColumn(
                name: "IsListedForResale",
                table: "TicketItems");
        }
    }
}
