FROM maven:3.9.9-eclipse-temurin-17 AS build
WORKDIR /workspace
COPY STORYSPACE/backend/pom.xml ./pom.xml
COPY STORYSPACE/backend/src ./src
# The production web app and REST API ship together from one Spring Boot origin.
COPY STORYSPACE/web/ ./src/main/resources/static/
RUN mvn -B -DskipTests package

FROM eclipse-temurin:17-jre-alpine
RUN apk add --no-cache python3
WORKDIR /app
COPY --from=build /workspace/target/storyspace-platform-0.1.0.jar /app/storyspace.jar
COPY STORYSPACE/backend/docker-entrypoint.sh /app/docker-entrypoint.sh
RUN chmod +x /app/docker-entrypoint.sh
EXPOSE 8080
ENTRYPOINT ["/app/docker-entrypoint.sh"]
