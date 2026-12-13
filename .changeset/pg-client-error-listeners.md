---
"@reelsaw/server": patch
---

A dropped database connection no longer stops the server. A connection held by a running job, or one listening for changes, could end the whole process when Postgres closed it. That connection is now closed and replaced, and the job carries on or retries as usual.
