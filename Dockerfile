FROM nginx:alpine

# Copy static site to Nginx default web root
COPY index.html /usr/share/nginx/html/index.html
COPY styles.css /usr/share/nginx/html/styles.css
COPY game.js /usr/share/nginx/html/game.js

# Expose container port 80 (map to any host port you prefer)
EXPOSE 80

# Default Nginx CMD from base image

