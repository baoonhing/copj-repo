FROM node:22-alpine

WORKDIR /app

# Cài đặt dependencies trước để tận dụng cache
COPY package*.json ./
RUN npm install --omit=dev

# Copy mã nguồn backend
COPY src ./src

EXPOSE 5000

CMD ["npm", "start"]