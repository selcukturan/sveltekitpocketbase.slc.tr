FROM alpine:latest
ARG PB_VERSION=0.43.1
# amd64 ya da arm64 (Apple Silicon, ARM sunucu): Docker BuildKit derlenen platforma göre verir
ARG TARGETARCH
RUN apk add --no-cache \
    unzip \
    ca-certificates \
    wget
RUN wget https://ganigeorgiev.com/meta/pocketbase/pocketbase/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_${TARGETARCH}.zip -O /tmp/pb.zip && \
    unzip /tmp/pb.zip -d /pb/ && \
    rm /tmp/pb.zip
COPY ./.slc-production/pocketbase/pb_hooks /pb/pb_hooks
COPY ./.slc-production/pocketbase/pb_migrations /pb/pb_migrations
COPY ./.slc-production/pocketbase/pb_public /pb/pb_public
EXPOSE 8097
CMD ["/pb/pocketbase", "serve", "--http=0.0.0.0:8097"]
