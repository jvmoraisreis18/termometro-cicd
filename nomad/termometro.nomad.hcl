variable "image" {
  type    = string
  default = "termometro:local"
}

job "termometro" {
  datacenters = ["dc1"]
  type        = "service"

  group "api" {
    count = 1

    network {
      mode = "host"
      port "http" {
        static = 18080
      }
    }

    service {
      name     = "termometro"
      provider = "nomad"
      port     = "http"

      check {
        name     = "health"
        type     = "http"
        path     = "/healthz"
        interval = "5s"
        timeout  = "2s"
      }
    }

    task "api" {
      driver = "docker"

      config {
        image        = var.image
        network_mode = "host"
      }

      env {
        PORT = "18080"
      }

      resources {
        cpu    = 100
        memory = 128
      }
    }
  }
}
