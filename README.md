# Mini Judge

An online judge that runs Java submissions in Docker, using Express, BullMQ and Redis.

Verdicts: Accepted, Wrong Answer, Compile Error, Runtime Error, Time Limit Exceeded.

## Run locally
Requires Node.js and Docker.

    docker pull eclipse-temurin:21-jdk
    docker run -d --name judge-redis -p 127.0.0.1:6380:6379 redis:7
    npm install
    npm start
    npm run worker   # in another terminal

Open http://localhost:3000. Local use only, not hardened for untrusted users.

## Load test
20 simultaneous submissions on a MacBook Air, 2 concurrent jobs per worker, one run each: 1 worker 24.6 s total (median 14.9 s), 2 workers 14.8 s total (median 8.7 s). All Accepted.

## Screenshot
![Mini Judge](screenshot.png)

## Python and rate limit
Supports Java and Python. Limited to 5 submissions per minute per IP (change with RATE_LIMIT). Run once first: docker pull python:3.12-slim
