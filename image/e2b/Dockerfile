FROM ubuntu:24.04

USER root
COPY install-base.sh enable-units.sh install-tools.sh install-computer.sh install-chrome.sh display-start.py computer-config.py desktop-session.conf display.service desktop.service chrome.service computer-config.service /opt/conductive-image-build/
COPY runtime-settings.sh install-relay.sh port-relay.py port-relay.service /opt/conductive-image-build/
RUN . /opt/conductive-image-build/runtime-settings.sh && \
  sh /opt/conductive-image-build/install-base.sh "$base_node_url" "$base_node_sha256" "$base_node_directory" && \
  sh /opt/conductive-image-build/install-relay.sh && \
  rm -rf /opt/conductive-image-build

USER user
WORKDIR /home/user
