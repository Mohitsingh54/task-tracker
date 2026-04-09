FROM node:24-alpine

WORKDIR /app

COPY package.json ./
COPY server.js ./
COPY public ./public
COPY data ./data

EXPOSE 3000

CMD ["npm", "start"]
