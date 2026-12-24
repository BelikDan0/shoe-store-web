import pymssql

def getConnection():
  server = "localhost"
  user = "shoe_user"
  password = "StrongPass_123!"
  conn = pymssql.connect(server, user, password, "shoeStore2")
  return conn
