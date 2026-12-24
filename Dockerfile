FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json ./
COPY server ./server
COPY public ./public
ENV NODE_ENV=production
ENV PORT=8080
ENV TRANSLATE_PROXY_PORT=8092
ENV DATA_DIR=/data
EXPOSE 8080 8092
CMD ["node", "server/index.mjs"]
