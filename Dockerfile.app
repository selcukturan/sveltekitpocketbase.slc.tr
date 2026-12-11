# Stage 1: Builder
FROM node:24-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
RUN npm ci --omit=dev

# Stage 2: Runtime (sadece gerekli dosyalar)
FROM node:24-alpine
WORKDIR /app
COPY --from=builder /app/build ./build
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
EXPOSE 5554
ENV NODE_ENV=production
# root yerine imajdaki kısıtlı kullanıcı (dosyalar root'a ait, yalnızca okunur; uygulama diske yazmaz)
USER node
CMD ["node", "build/index.js"]
