pipeline {
    agent any

    parameters {
        booleanParam(
            name: 'STRICT_TRIVY_GATE',
            defaultValue: false,
            description: 'Fail pipeline before deployment if HIGH or CRITICAL vulnerabilities are found by Trivy'
        )
    }

    environment {
        IMAGE_NAME     = 'smart-neighbourhood-sharing'
        IMAGE_TAG      = "${env.BUILD_NUMBER ?: 'local'}"
        CONTAINER_NAME = 'neighbourhood-sharing-app'
        APP_PORT       = '5000'
        VOLUME_NAME    = 'neighbourhood_sqlite_data'
    }

    stages {
        stage('1. GitHub Checkout') {
            steps {
                checkout scm
            }
        }

        stage('2. Docker Build') {
            steps {
                script {
                    if (isUnix()) {
                        sh "docker build -t ${IMAGE_NAME}:${IMAGE_TAG} -t ${IMAGE_NAME}:latest ."
                    } else {
                        bat "docker build -t ${IMAGE_NAME}:${IMAGE_TAG} -t ${IMAGE_NAME}:latest ."
                    }
                }
            }
        }

        stage('3. Trivy Security Scan') {
            steps {
                script {
                    def exitCodeFlag = params.STRICT_TRIVY_GATE ? '1' : '0'
                    if (isUnix()) {
                        sh """
                            trivy image --no-progress --severity HIGH,CRITICAL --ignore-unfixed --format table -o trivy-report.txt ${IMAGE_NAME}:${IMAGE_TAG}
                            cat trivy-report.txt
                            trivy image --no-progress --severity HIGH,CRITICAL --ignore-unfixed --exit-code ${exitCodeFlag} ${IMAGE_NAME}:${IMAGE_TAG}
                        """
                    } else {
                        bat """
                            trivy image --no-progress --severity HIGH,CRITICAL --ignore-unfixed --format table -o trivy-report.txt ${IMAGE_NAME}:${IMAGE_TAG}
                            type trivy-report.txt
                            trivy image --no-progress --severity HIGH,CRITICAL --ignore-unfixed --exit-code ${exitCodeFlag} ${IMAGE_NAME}:${IMAGE_TAG}
                        """
                    }
                }
            }
            post {
                always {
                    archiveArtifacts artifacts: 'trivy-report.txt', allowEmptyArchive: true
                }
            }
        }

        stage('4. Docker Run (Deploy)') {
            steps {
                script {
                    if (isUnix()) {
                        sh """
                            docker rm -f ${CONTAINER_NAME} || true
                            docker run -d --name ${CONTAINER_NAME} -p ${APP_PORT}:5000 -v ${VOLUME_NAME}:/app/data --restart unless-stopped ${IMAGE_NAME}:${IMAGE_TAG}
                        """
                    } else {
                        bat """
                            docker rm -f ${CONTAINER_NAME} 2>nul || exit /b 0
                            docker run -d --name ${CONTAINER_NAME} -p ${APP_PORT}:5000 -v ${VOLUME_NAME}:/app/data --restart unless-stopped ${IMAGE_NAME}:${IMAGE_TAG}
                        """
                    }
                }
            }
        }

        stage('5. Health Check Verification') {
            steps {
                script {
                    if (isUnix()) {
                        sh """
                            sleep 5
                            curl -f http://localhost:${APP_PORT}/api/health
                        """
                    } else {
                        powershell """
                            Start-Sleep -Seconds 5
                            Invoke-RestMethod -Uri http://localhost:${APP_PORT}/api/health | ConvertTo-Json
                        """
                    }
                }
            }
        }
    }

    post {
        success {
            echo "Deployment succeeded! Application is live at http://localhost:${APP_PORT}"
        }
        failure {
            echo "Pipeline failed. Review console output and Trivy report artifacts."
        }
    }
}
