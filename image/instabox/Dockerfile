FROM ubuntu:24.04

USER root
COPY image/linux/ /opt/conductive-image-build/
RUN sh /opt/conductive-image-build/install-base.sh \
  https://nodejs.org/dist/v24.22.2/node-v24.22.2-linux-x64.tar.gz \
  361718c444e49af2ca5a110c83ba6a8901143f23ab285ebbef0341f391f482a9 \
  /opt/conductive-base/node/24.22.2 && \
  rm -rf /opt/conductive-image-build

USER user
WORKDIR /home/user
