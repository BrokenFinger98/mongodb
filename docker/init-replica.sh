#!/bin/bash

# Wait for MongoDB to start
sleep 10

# Initialize replica set
mongosh --host mongo-primary:27017 -u admin -p admin123 --authenticationDatabase admin <<EOF
rs.initiate({
  _id: "rs0",
  members: [
    { _id: 0, host: "mongo-primary:27017", priority: 2 },
    { _id: 1, host: "mongo-secondary1:27017", priority: 1 },
    { _id: 2, host: "mongo-secondary2:27017", priority: 1 }
  ]
})
EOF

echo "Replica set initialized!"
