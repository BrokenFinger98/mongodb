# MongoDB Docker Configurations

## Single Instance

```bash
cd docker
docker-compose up -d
```

Connection URI: `mongodb://admin:admin123@localhost:27017/learning?authSource=admin`

## Replica Set (3 nodes)

### Setup

1. Generate keyfile for replica set authentication:
```bash
cd docker
openssl rand -base64 756 > keyfile
chmod 400 keyfile
```

2. Start replica set:
```bash
docker-compose -f docker-compose.replica.yml up -d
```

3. Initialize replica set (run once):
```bash
docker exec -it mongo-primary mongosh -u admin -p admin123 --authenticationDatabase admin
```

Then run:
```javascript
rs.initiate({
  _id: "rs0",
  members: [
    { _id: 0, host: "mongo-primary:27017", priority: 2 },
    { _id: 1, host: "mongo-secondary1:27017", priority: 1 },
    { _id: 2, host: "mongo-secondary2:27017", priority: 1 }
  ]
})
```

4. Verify replica set status:
```javascript
rs.status()
```

Connection URI: `mongodb://admin:admin123@localhost:27017,localhost:27018,localhost:27019/learning?authSource=admin&replicaSet=rs0`

Application profile: `spring.profiles.active=replica`

## Sharded Cluster

### Setup

1. Start all services:
```bash
docker-compose -f docker-compose.sharding.yml up -d
```

2. Initialize config server replica set:
```bash
docker exec -it config-server1 mongosh --port 27017
```

```javascript
rs.initiate({
  _id: "configReplSet",
  configsvr: true,
  members: [
    { _id: 0, host: "config-server1:27017" },
    { _id: 1, host: "config-server2:27017" },
    { _id: 2, host: "config-server3:27017" }
  ]
})
```

3. Initialize shard1 replica set:
```bash
docker exec -it shard1-server1 mongosh --port 27017
```

```javascript
rs.initiate({
  _id: "shard1ReplSet",
  members: [
    { _id: 0, host: "shard1-server1:27017" },
    { _id: 1, host: "shard1-server2:27017" }
  ]
})
```

4. Initialize shard2 replica set:
```bash
docker exec -it shard2-server1 mongosh --port 27017
```

```javascript
rs.initiate({
  _id: "shard2ReplSet",
  members: [
    { _id: 0, host: "shard2-server1:27017" },
    { _id: 1, host: "shard2-server2:27017" }
  ]
})
```

5. Add shards to cluster (via mongos):
```bash
docker exec -it mongos-router mongosh --port 27017
```

```javascript
sh.addShard("shard1ReplSet/shard1-server1:27017,shard1-server2:27017")
sh.addShard("shard2ReplSet/shard2-server1:27017,shard2-server2:27017")
sh.status()
```

Connection URI: `mongodb://localhost:27017`

## Cleanup

```bash
# Stop and remove containers
docker-compose down
docker-compose -f docker-compose.replica.yml down
docker-compose -f docker-compose.sharding.yml down

# Remove volumes (WARNING: deletes all data)
docker volume prune
```
