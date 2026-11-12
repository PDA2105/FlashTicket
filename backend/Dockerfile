# ==========================================
# STAGE 1: BUILD (Sử dụng .NET 10 SDK)
# ==========================================
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# 1. Copy solution & các file .csproj trước để tận dụng Layer Caching cho NuGet restore
COPY ["FlashTicket.slnx", "./"]
COPY ["FlashTicket.Domain/FlashTicket.Domain.csproj", "FlashTicket.Domain/"]
COPY ["FlashTicket.Application/FlashTicket.Application.csproj", "FlashTicket.Application/"]
COPY ["FlashTicket.Infrastructure/FlashTicket.Infrastructure.csproj", "FlashTicket.Infrastructure/"]
COPY ["FlashTicket.API/FlashTicket.API.csproj", "FlashTicket.API/"]

RUN dotnet restore "FlashTicket.API/FlashTicket.API.csproj"

# 2. Copy toàn bộ mã nguồn và biên dịch bản Release
COPY . .
RUN dotnet publish "FlashTicket.API/FlashTicket.API.csproj" \
    -c Release \
    -o /app/publish \
    /p:UseAppHost=false

# ==========================================
# STAGE 2: FINAL RUNTIME (Chỉ chứa ASP.NET Runtime)
# ==========================================
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

# Lắng nghe trên cổng 8080 theo chuẩn container .NET hiện đại
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080

# Đảm bảo thư mục lưu ảnh upload tồn tại để mount Volume ổn định
RUN mkdir -p /app/wwwroot/uploads

# Copy kết quả đã publish từ Stage 1
COPY --from=build /app/publish .

ENTRYPOINT ["dotnet", "FlashTicket.API.dll"]

