#Java runtime
FROM eclipse-temurin:21-alpine
# Set working directory
WORKDIR /app
# Copy jar
COPY target/address-service-0.0.1-SNAPSHOT.jar app.jar
# Expose port
EXPOSE 8084
# Run app
ENTRYPOINT ["java", "-jar", "app.jar"]
