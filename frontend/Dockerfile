# ==========================================
# STAGE 1: BUILD (Node 20 Alpine)
# ==========================================
FROM node:20-alpine AS build
WORKDIR /app

# 1. Cài đặt dependencies trước để tận dụng Docker Layer Caching
COPY package.json package-lock.json ./
RUN npm ci

# 2. Nhận biến môi trường build-time từ Docker Compose
ARG VITE_API_BASE_URL=http://localhost:5213/api
ARG VITE_GOOGLE_CLIENT_ID=""

ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID

# 3. Copy source code và build production bundle (tsc -b && vite build)
COPY . .
RUN npm run build

# ==========================================
# STAGE 2: PRODUCTION (Nginx Alpine ~40MB)
# ==========================================
FROM nginx:alpine AS production

# Xóa file cấu hình mặc định và thay bằng nginx.conf hỗ trợ SPA Routing
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy thư mục dist/ đã biên dịch từ Stage 1
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]

