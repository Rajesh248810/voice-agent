module.exports = {
    apps: [
        {
            name: "zomato-frontend",
            script: "npm",
            args: "run preview -- --port 5000 --host 0.0.0.0",
            cwd: "/var/www/openclaw/frontend",
            env: {
                NODE_ENV: "production",
            }
        },
        {
            name: "whatsapp-microservice",
            script: "index.js",
            cwd: "/var/www/openclaw/whatsapp_service",
            env: {
                NODE_ENV: "production",
                PORT: 3001,
                DJANGO_AI_URL: "http://localhost:8000/ai/whatsapp-openclaw/"
            }
        }
    ]
};
