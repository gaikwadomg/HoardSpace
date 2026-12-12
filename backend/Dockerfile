FROM node:22-alpine AS base
WORKDIR /app
COPY package.json ./
COPY shared/package.json ./shared/
COPY backend/package.json ./backend/
COPY database/ ./database/
RUN npm install --workspace=shared --workspace=backend
COPY shared/ ./shared/
COPY backend/ ./backend/
RUN npx prisma generate --schema=database/schema/schema.prisma
RUN npm --workspace=shared run build && npm --workspace=backend run build
EXPOSE 4000
CMD ["node", "backend/dist/server.js"]
