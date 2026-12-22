# Mini Judge

A small online judge that compiles and runs Java submissions inside Docker.

## Features
- Verdicts: Accepted, Wrong Answer, Compile Error, Runtime Error, Time Limit Exceeded
- Isolated runs with no network and limits on memory, CPU and processes
- BullMQ and Redis queue that judges two submissions at a time
- Three problems with multiple test cases

## Flow
Web page -> Express API -> BullMQ queue -> Worker -> Docker -> Verdict

## Run locally
Requires Node.js and Docker.

    docker pull eclipse-temurin:21-jdk
    docker run -d --name judge-redis -p 127.0.0.1:6380:6379 redis:7
    npm install
    node server.js

Open http://localhost:3000

## Limitations
Local use only. It is not hardened for untrusted public users.
