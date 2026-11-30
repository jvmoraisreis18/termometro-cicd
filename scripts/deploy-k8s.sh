#!/usr/bin/env bash
set -euo pipefail

image="${1:?Informe a imagem Docker}"
kubectl set image --local -f k8s/deployment.yaml "api=$image" -o yaml | kubectl apply -f -
kubectl apply -f k8s/service.yaml
kubectl rollout status deployment/termometro --timeout=120s
kubectl get pods,service -l app=termometro

kubectl port-forward service/termometro 18081:80 &
forward_pid=$!
trap 'kill "$forward_pid" 2>/dev/null || true' EXIT
bash scripts/smoke.sh http://127.0.0.1:18081
