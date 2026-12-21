import mysql.connector
from .config.settings import DATABASE

class Database:
    def __init__(self):
        self.connection = mysql.connector.connect(**DATABASE)
        self.cursor = self.connection.cursor(dictionary=True)

    def execute(self, query, values=None):
        self.cursor.execute(query, values or ())
        self.connection.commit()
        return self.cursor.lastrowid

    def fetch_one(self, query, values=None):
        self.cursor.execute(query, values or ())
        return self.cursor.fetchone()

    def fetch_all(self, query, values=None):
        self.cursor.execute(query, values or ())
        return self.cursor.fetchall()

    def __del__(self):
        self.cursor.close()
        self.connection.close()

class UserDatabase(Database):
    def get_user_by_username(self, username):
        query = "SELECT * FROM users WHERE username = %s"
        return self.fetch_one(query, (username,))

    def create_user(self, username, password_hash):
        query = "INSERT INTO users (username, password_hash) VALUES (%s, %s)"
        return self.execute(query, (username, password_hash))
