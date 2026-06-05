FROM postgres:16-alpine

RUN apk add --no-cache --virtual .build-deps \
    build-base \
    git \
    postgresql16-dev \
    clang \
    llvm \
    && ln -sf /usr/bin/clang /usr/bin/clang-19 \
    && ln -sf /usr/lib/llvm21/bin/llvm-lto /usr/lib/llvm19/bin/llvm-lto 2>/dev/null; mkdir -p /usr/lib/llvm19/bin && ln -sf /usr/lib/llvm21/bin/llvm-lto /usr/lib/llvm19/bin/llvm-lto \
    && cd /tmp \
    && git clone --branch v0.7.4 https://github.com/pgvector/pgvector.git \
    && cd pgvector \
    && make \
    && make install \
    && rm -rf /tmp/pgvector \
    && apk del .build-deps
