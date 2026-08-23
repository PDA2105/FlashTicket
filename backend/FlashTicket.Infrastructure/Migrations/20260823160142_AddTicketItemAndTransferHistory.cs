using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FlashTicket.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddTicketItemAndTransferHistory : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "TicketItems",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    OrderId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    TicketId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    UserId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    QrCodeToken = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    TransferCount = table.Column<int>(type: "int", nullable: false),
                    MaxAllowedTransfers = table.Column<int>(type: "int", nullable: false),
                    IsUsed = table.Column<bool>(type: "bit", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TicketItems", x => x.Id);
                    table.ForeignKey(
                        name: "FK_TicketItems_Orders_OrderId",
                        column: x => x.OrderId,
                        principalTable: "Orders",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_TicketItems_Tickets_TicketId",
                        column: x => x.TicketId,
                        principalTable: "Tickets",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_TicketItems_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "TicketTransferHistories",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    TicketItemId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    FromUserId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ToUserId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    OldQrCodeToken = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    NewQrCodeToken = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    TransferredAt = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TicketTransferHistories", x => x.Id);
                    table.ForeignKey(
                        name: "FK_TicketTransferHistories_TicketItems_TicketItemId",
                        column: x => x.TicketItemId,
                        principalTable: "TicketItems",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_TicketTransferHistories_Users_FromUserId",
                        column: x => x.FromUserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_TicketTransferHistories_Users_ToUserId",
                        column: x => x.ToUserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_TicketItems_OrderId",
                table: "TicketItems",
                column: "OrderId");

            migrationBuilder.CreateIndex(
                name: "IX_TicketItems_TicketId",
                table: "TicketItems",
                column: "TicketId");

            migrationBuilder.CreateIndex(
                name: "IX_TicketItems_UserId",
                table: "TicketItems",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_TicketTransferHistories_FromUserId",
                table: "TicketTransferHistories",
                column: "FromUserId");

            migrationBuilder.CreateIndex(
                name: "IX_TicketTransferHistories_TicketItemId",
                table: "TicketTransferHistories",
                column: "TicketItemId");

            migrationBuilder.CreateIndex(
                name: "IX_TicketTransferHistories_ToUserId",
                table: "TicketTransferHistories",
                column: "ToUserId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "TicketTransferHistories");

            migrationBuilder.DropTable(
                name: "TicketItems");
        }
    }
}
