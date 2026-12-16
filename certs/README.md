# Supabase database CA

`supabase-ca.crt` is the public Supabase Root 2021 CA certificate. It contains no private key or application credential.

Source: the **Download certificate** link under the project's Supabase Database Settings → SSL configuration:

https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt

SHA-256 fingerprint:

```text
80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA
```

The runtime connection uses `sslmode=verify-full` and this CA file to verify the pooler certificate and hostname. Next.js includes the certificate in server deployment traces. If Supabase rotates its CA, obtain the replacement from the dashboard and update the certificate before changing the connection configuration.
