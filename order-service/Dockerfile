# ==========================================
# STAGE 1: Build JAR using Maven
# ==========================================
FROM maven:3.8.5-openjdk-17 AS builder
WORKDIR /app
COPY pom.xml .
# Download dependencies first (can be cached)
RUN msn_dep_cache=1 mvn dependency:go-offline -B
COPY src ./src
RUN mvn package -DskipTests -B

# ==========================================
# STAGE 2: Micro runtime image
# ==========================================
FROM openjdk:17-slim
WORKDIR /app
COPY --from=builder /app/target/*.jar app.jar
EXPOSE 8081
ENTRYPOINT ["java", "-jar", "app.jar"]
