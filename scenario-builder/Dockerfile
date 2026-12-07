FROM node:22-alpine
RUN apk add --no-cache ffmpeg
WORKDIR /app
COPY index.html server.cjs package.json ./
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "server.cjs"]
