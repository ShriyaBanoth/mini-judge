# Mini Judge

An online judge that runs Java submissions in Docker, using Express, BullMQ and Redis.

Verdicts: Accepted, Wrong Answer, Compile Error, Runtime Error, Time Limit Exceeded.

## Run locally
Requires Node.js and Docker.

    docker pull eclipse-temurin:21-jdk
    docker run -d --name judge-redis -p 127.0.0.1:6380:6379 redis:7
    npm install
    node server.js

Open http://localhost:3000. Local use only, not hardened for untrusted users.
