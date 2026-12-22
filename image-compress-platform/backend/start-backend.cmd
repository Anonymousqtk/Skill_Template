@echo off
set SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/imagecompress
set SPRING_DATASOURCE_USERNAME=imagecompress
set SPRING_DATASOURCE_PASSWORD=change_me
set JWT_SECRET=change_this_to_a_long_random_secret_at_least_32_chars_xyz
"C:\Program Files\Java\jdk-21.0.10\bin\java.exe" -jar "F:\Code\CodeAIReview\Skill\image-compress-platform/backend/target/image-compress-backend-1.0.0.jar"
