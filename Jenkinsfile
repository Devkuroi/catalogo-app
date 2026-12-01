pipeline {
    agent any

    options {
        buildDiscarder(logRotator(numToKeepStr: '15', artifactNumToKeepStr: '5'))
        timestamps()
        disableConcurrentBuilds()
    }

    environment {
        APP_NAME = 'PromoCatalogo'
        CI       = 'true'
    }

    stages {
        stage('Checkout & Entorno') {
            steps {
                script {
                    echo "=================================================="
                    echo " Iniciando Pipeline de Integración Continua (CI)"
                    echo " Proyecto: ${env.APP_NAME} (Node.js)"
                    echo " Commit: ${env.GIT_COMMIT ?: 'Local / SCM Head'}"
                    echo " Rama:   ${env.GIT_BRANCH ?: 'main'}"
                    echo "=================================================="

                    if (isUnix()) {
                        sh 'git --version'
                        def hasNode = sh(script: 'command -v node >/dev/null 2>&1', returnStatus: true) == 0
                        if (!hasNode) {
                            error "Node.js no está instalado en el agente de Jenkins. Instálalo (por ejemplo: apt-get install -y nodejs npm) y vuelve a ejecutar."
                        }
                        sh 'node -v'
                        sh 'npm -v'
                    } else {
                        bat 'git --version'
                        bat 'node -v'
                        bat 'npm -v'
                    }
                }
            }
        }

        stage('Instalación de Dependencias') {
            steps {
                script {
                    echo ">> Instalando dependencias con npm ci..."
                    if (isUnix()) {
                        sh 'npm ci'
                    } else {
                        bat 'npm ci'
                    }
                }
            }
        }

        stage('Verificación de Sintaxis (Linting)') {
            steps {
                script {
                    echo ">> Validando sintaxis de archivos JavaScript..."
                    if (isUnix()) {
                        sh '''
                            find . -type f -name "*.js" ! -path "./node_modules/*" -print0 | xargs -0 -n1 node --check
                        '''
                        echo "✔ Sintaxis JavaScript verificada sin errores."
                    } else {
                        powershell '''
                            $failed = $false
                            Get-ChildItem -Recurse -Filter *.js | Where-Object { $_.FullName -notmatch "node_modules" } | ForEach-Object {
                                & node --check $_.FullName
                                if ($LASTEXITCODE -ne 0) {
                                    Write-Error "Fallo de sintaxis en $($_.FullName)"
                                    $failed = $true
                                }
                            }
                            if ($failed) { exit 1 }
                            Write-Host "✔ Sintaxis JavaScript verificada sin errores."
                        '''
                    }
                }
            }
        }

        stage('Pruebas Automatizadas') {
            steps {
                script {
                    echo ">> Ejecutando suite de pruebas automatizadas..."
                    if (isUnix()) {
                        sh 'npm test'
                    } else {
                        bat 'npm test'
                    }
                }
            }
            post {
                always {
                    // Publica reporte JUnit si existe
                    junit allowEmptyResults: true, testResults: 'tests/junit.xml'
                }
            }
        }

        stage('Auditoría de Seguridad y Calidad') {
            steps {
                script {
                    echo ">> Verificando archivos clave y que no se versionen secretos..."
                    if (isUnix()) {
                        sh '''
                            test -f index.js           || { echo "Falta index.js"; exit 1; }
                            test -f package.json       || { echo "Falta package.json"; exit 1; }
                            test -f package-lock.json  || { echo "Falta package-lock.json"; exit 1; }
                            test -f sql/database.sql   || { echo "Falta sql/database.sql"; exit 1; }
                            if git ls-files --error-unmatch .env >/dev/null 2>&1; then
                                echo "✖ El archivo .env está versionado en git"; exit 1
                            fi
                            echo "✔ Archivos de arquitectura y seguridad verificados."
                        '''
                    } else {
                        powershell '''
                            foreach ($f in @("index.js", "package.json", "package-lock.json", "sql/database.sql")) {
                                if (-not (Test-Path $f)) { Write-Error "Falta $f"; exit 1 }
                            }
                            $env_versionado = git ls-files .env
                            if ($env_versionado) { Write-Error "El archivo .env está versionado en git"; exit 1 }
                            Write-Host "✔ Archivos de arquitectura y seguridad verificados."
                        '''
                    }
                }
            }
        }

        stage('Empaquetado de Artefacto (Build)') {
            steps {
                script {
                    echo ">> Empaquetando artefacto listo para despliegue..."
                    if (isUnix()) {
                        sh '''
                            tar -czf dist_promocatalogo.tar.gz app assets sql index.js package.json package-lock.json README.md
                            echo "✔ Artefacto dist_promocatalogo.tar.gz generado con éxito."
                        '''
                    } else {
                        powershell '''
                            if (Test-Path "dist_promocatalogo.zip") { Remove-Item "dist_promocatalogo.zip" }
                            Compress-Archive -Path "app", "assets", "sql", "index.js", "package.json", "package-lock.json", "README.md" -DestinationPath "dist_promocatalogo.zip" -Force
                            Write-Host "✔ Artefacto dist_promocatalogo.zip generado con éxito."
                        '''
                    }
                }
            }
            post {
                success {
                    archiveArtifacts artifacts: '*.zip, *.tar.gz, tests/junit.xml', allowEmptyArchive: true
                }
            }
        }
    }

    post {
        success {
            echo "=================================================="
            echo " ✔ Pipeline de Jenkins ejecutado con ÉXITO."
            echo " Verificaciones, pruebas y empaquetado completados."
            echo "=================================================="
        }
        failure {
            echo "=================================================="
            echo " ✖ FALLO en el Pipeline de Jenkins."
            echo " Revisa los registros del paso correspondiente."
            echo "=================================================="
        }
    }
}