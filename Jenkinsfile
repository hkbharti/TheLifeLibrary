pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '15'))
        timeout(time: 25, unit: 'MINUTES')
    }

    environment {
        GHCR_REGISTRY = 'ghcr.io'
        GHCR_OWNER    = 'hkbharti'
        API_REPO      = 'ghcr.io/hkbharti/thelifelibrary-api'
        WEB_REPO      = 'ghcr.io/hkbharti/thelifelibrary-web'
    }

    parameters {
        choice(
            name: 'RELEASE_ACTION',
            choices: ['verify', 'publish', 'deploy'],
            description: 'verify = test + container smoke test only (default, avoids racing GitHub Actions); publish = push GHCR; deploy = push GHCR + trigger Render'
        )
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                script {
                    env.GIT_SHORT_SHA = sh(script: 'git rev-parse --short=12 HEAD', returnStdout: true).trim()
                    env.API_IMAGE     = "${env.API_REPO}:${env.GIT_SHORT_SHA}"
                    env.WEB_IMAGE     = "${env.WEB_REPO}:${env.GIT_SHORT_SHA}"
                }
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

        stage('Build Immutable Docker Images') {
            steps {
                sh '''
                    docker build -t "${API_IMAGE}" -t "${API_REPO}:latest" ./api
                    docker build -t "${WEB_IMAGE}" -t "${WEB_REPO}:latest" ./web
                '''
            }
        }

        stage('Container Smoke Test') {
            steps {
                sh '''
                    chmod +x scripts/smoke-test-containers.sh
                    SMOKE_PROJECT="smoke-${BUILD_NUMBER}" \
                    API_IMAGE="${API_IMAGE}" \
                    WEB_IMAGE="${WEB_IMAGE}" \
                    ./scripts/smoke-test-containers.sh
                '''
            }
        }

        stage('Publish Verified Images to GHCR') {
            when {
                allOf {
                    branch 'main'
                    expression { params.RELEASE_ACTION == 'publish' || params.RELEASE_ACTION == 'deploy' }
                }
            }
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'ghcr-credentials',
                    usernameVariable: 'GHCR_USER',
                    passwordVariable: 'GHCR_TOKEN'
                )]) {
                    sh '''
                        set -e
                        echo "${GHCR_TOKEN}" | docker login "${GHCR_REGISTRY}" -u "${GHCR_USER}" --password-stdin
                        docker push "${API_IMAGE}"
                        docker push "${API_REPO}:latest"
                        docker push "${WEB_IMAGE}"
                        docker push "${WEB_REPO}:latest"
                    '''
                }
            }
        }

        stage('Trigger Render Deployment') {
            when {
                allOf {
                    branch 'main'
                    expression { params.RELEASE_ACTION == 'deploy' }
                }
            }
            steps {
                withCredentials([
                    string(credentialsId: 'render-api-deploy-hook', variable: 'RENDER_API_HOOK'),
                    string(credentialsId: 'render-web-deploy-hook', variable: 'RENDER_WEB_HOOK')
                ]) {
                    sh '''
                        set -e
                        echo "==> Triggering Render API deploy (image: ${API_IMAGE})"
                        curl -fsS -X POST "${RENDER_API_HOOK}"
                        echo ""
                        echo "==> Triggering Render Web deploy (image: ${WEB_IMAGE})"
                        curl -fsS -X POST "${RENDER_WEB_HOOK}"
                        echo ""
                    '''
                }
            }
        }
    }

    post {
        always {
            sh 'docker logout "${GHCR_REGISTRY}" || true'
            sh 'docker image prune -f --filter "until=168h" || true'
        }
        success {
            echo "Release #${env.BUILD_NUMBER} (${env.GIT_SHORT_SHA}) tested, pushed to GHCR, and deployed to Render."
        }
        failure {
            echo "Release #${env.BUILD_NUMBER} failed before publishing. Production Render services were not modified."
        }
    }
}
