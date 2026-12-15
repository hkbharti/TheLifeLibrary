pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '15'))
        timeout(time: 20, unit: 'MINUTES')
    }

    environment {
        APP_NAME        = 'thelifelibrary'
        API_IMAGE       = "thelifelibrary-api:${env.BUILD_NUMBER}"
        WEB_IMAGE       = "thelifelibrary-web:${env.BUILD_NUMBER}"
        COMPOSE_FILE    = 'docker-compose.prod.yml'
        DEPLOY_ENV_FILE = '/opt/thelifelibrary/.env'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Build & Test (Parallel)') {
            parallel {
                stage('Spring Boot API (Java 21 + Embedded Postgres)') {
                    steps {
                        sh 'mvn -f api/pom.xml -B clean verify'
                    }
                    post {
                        always {
                            junit allowEmptyResults: true, testResults: 'api/target/surefire-reports/*.xml'
                        }
                    }
                }

                stage('Next.js Web (Typecheck + Build)') {
                    steps {
                        sh '''
                            npm --prefix web ci
                            npm --prefix web run typecheck
                            npm --prefix web run build
                        '''
                    }
                }
            }
        }

        stage('Build Docker Images') {
            steps {
                sh '''
                    docker build -t ${API_IMAGE} -t thelifelibrary-api:latest ./api
                    docker build -t ${WEB_IMAGE} -t thelifelibrary-web:latest ./web
                '''
            }
        }

        stage('Deploy to Production') {
            when {
                branch 'main'
            }
            steps {
                sh '''
                    chmod +x scripts/deploy.sh scripts/backup-db.sh
                    ENV_FILE="${DEPLOY_ENV_FILE}" COMPOSE_FILE="${COMPOSE_FILE}" ./scripts/deploy.sh
                '''
            }
        }

        stage('Post-Deploy Smoke Check') {
            when {
                branch 'main'
            }
            steps {
                sh '''
                    set -e
                    curl -fsS --retry 10 --retry-delay 3 http://127.0.0.1:8080/actuator/health
                    curl -fsS --retry 5 --retry-delay 2 http://127.0.0.1:8080/api/public/projects > /dev/null
                    curl -fsS --retry 5 --retry-delay 2 http://127.0.0.1:3000/ > /dev/null
                    echo "All production smoke checks passed."
                '''
            }
        }
    }

    post {
        always {
            sh 'docker image prune -f --filter "until=168h" || true'
        }
        success {
            echo "TheLifeLibrary pipeline #${env.BUILD_NUMBER} succeeded."
        }
        failure {
            echo "TheLifeLibrary pipeline #${env.BUILD_NUMBER} failed. Inspect console logs and JUnit reports."
        }
    }
}
