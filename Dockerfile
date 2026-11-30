FROM node:22-bookworm-slim
WORKDIR /app
COPY src/ ./src/
USER node
EXPOSE 3000
CMD ["node", "src/server.js"]
