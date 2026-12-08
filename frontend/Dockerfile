FROM nginx:alpine

# Копируем все файлы фронтенда в папку Nginx
COPY . /usr/share/nginx/html

# Открываем 80 порт (стандартный для HTTP)
EXPOSE 80

# Запускаем Nginx
CMD ["nginx", "-g", "daemon off;"]