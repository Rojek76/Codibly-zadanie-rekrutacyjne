# --- build ---
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app

# download dependencies in a separate layer, so code changes don't re-download them
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -B -q dependency:go-offline

COPY src src
# tests run in CI / locally; the image build only packages the app
RUN ./mvnw -B -q package -DskipTests

# --- run ---
FROM eclipse-temurin:21-jre
WORKDIR /app

RUN useradd --system --uid 1001 app
USER app

COPY --from=build /app/target/*.jar app.jar

# free hosting plans have little memory - let the JVM size its heap from the container limit
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75"
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
