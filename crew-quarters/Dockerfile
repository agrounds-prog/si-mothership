FROM node:24-alpine
WORKDIR /app
COPY crew-quarters/ ./
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "alpha-server.cjs"]
