FROM node:20

WORKDIR /app

# Pass the build argument as an environment variable for Vite
ENV VITE_BACKEND_BASE_URL=http://192.168.1.28:4000

COPY package*.json ./

RUN npm install

COPY . .

EXPOSE 5173

CMD ["npm", "run", "dev"]
