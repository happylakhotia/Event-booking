FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma
COPY prisma.config.js ./

RUN npm ci --omit=dev

# Dummy DIRECT_URL only for offline `prisma generate` during image build
RUN DIRECT_URL="postgresql://localhost:5432/postgres" npx prisma generate

COPY src ./src
COPY api ./api

ENV NODE_ENV=production
EXPOSE 3000

CMD ["npm", "start"]
