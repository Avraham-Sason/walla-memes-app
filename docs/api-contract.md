# API Contract

Base URL: `http://localhost:3001/api` by default.

All responses are JSON. Validation errors use the shared error shape:

```json
{
  "statusCode": 400,
  "message": ["limit must not be less than 1"],
  "error": "Bad Request"
}
```

Scope note: this home-assignment API intentionally leaves `PATCH /memes/:id` unauthenticated. A production version should add authentication, per-user authorization, edit audit logs, user-aware rate limits, and CSRF/credential handling if cookie sessions are introduced.

## Health

### `GET /health`

Checks that the API can reach MongoDB.

Success response, `200`:

```json
{
  "status": "ok",
  "dependencies": {
    "database": "ok"
  }
}
```

Unavailable dependency response, `503`:

```json
{
  "statusCode": 503,
  "message": "Service Unavailable",
  "error": "ServiceUnavailableException"
}
```

## Memes

### `GET /memes`

Returns a cursor-paginated list of memes.

Query parameters:

| Name     | Type   | Required | Rules                                                |
| -------- | ------ | -------- | ---------------------------------------------------- |
| `limit`  | number | no       | Integer from 1 to 50. Default `10`.                  |
| `cursor` | string | no       | Cursor returned by the previous page. Max 100 chars. |
| `search` | string | no       | Meme name search. Max 100 chars.                     |

Success response, `200`:

```json
{
  "items": [
    {
      "id": "imgflip-30b1gx",
      "name": "Drake Hotline Bling",
      "url": "https://i.imgflip.com/30b1gx.jpg"
    }
  ],
  "limit": 10,
  "total": 1,
  "hasMore": false,
  "nextCursor": "65f1c2f7b9d3a0f6a8fef001"
}
```

Invalid query response, `400`:

```json
{
  "statusCode": 400,
  "message": ["limit must not be less than 1"],
  "error": "Bad Request"
}
```

### `PATCH /memes/:id`

Updates a meme name. `id` can be the stable `sourceId` returned by the API, or a legacy MongoDB ObjectId.

Path parameters:

| Name | Type   | Rules                                           |
| ---- | ------ | ----------------------------------------------- |
| `id` | string | 1 to 100 chars; letters, numbers, `_`, and `-`. |

Request body:

```json
{
  "name": "Updated meme name"
}
```

Body rules:

| Name   | Type   | Required | Rules                    |
| ------ | ------ | -------- | ------------------------ |
| `name` | string | yes      | Trimmed; 1 to 200 chars. |

Success response, `200`:

```json
{
  "id": "imgflip-30b1gx",
  "name": "Updated meme name",
  "url": "https://i.imgflip.com/30b1gx.jpg"
}
```

Not found response, `404`:

```json
{
  "statusCode": 404,
  "message": "Meme not found",
  "error": "Not Found"
}
```

Duplicate key response, `409`:

```json
{
  "statusCode": 409,
  "message": "Duplicate key conflict",
  "error": "Conflict"
}
```
