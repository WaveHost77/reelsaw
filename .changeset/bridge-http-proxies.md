---
"@reelsaw/server": patch
---

Clip windows downloaded through an `http://` proxy with a username and password now go through the same local bridge as `https://` proxies. ffmpeg only sends proxy credentials after a `407` challenge, so a proxy that answers an unauthenticated request with another error (such as `400 Bad Request`) failed every full-quality window, and clips rendered from the preview copy.
