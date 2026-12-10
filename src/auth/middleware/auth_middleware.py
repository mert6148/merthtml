from functools import wraps
from flask import request, jsonify
from ..utils.security import verify_token

def require_auth(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get('Authorization', '')
        parts = auth_header.split()
        if len(parts) != 2 or parts[0].lower() != 'bearer':
            return jsonify({'error': 'No token provided'}), 401
        user_id = verify_token(parts[1])
        if not user_id:
            return jsonify({'error': 'Invalid token'}), 401

        return f(*args, **kwargs)
    return decorated

def require_admin(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('Authorization')
        if not token:
            return jsonify({'error': 'No token provided'}), 401

        user_id = verify_token(token.split(' ')[1])
        if not user_id:
            return jsonify({'error': 'Invalid token'}), 401

        from ..models.user import User
        user = User.find_by_id(user_id)
        if not user or user.get('role') != 'admin':
            return jsonify({'error': 'Admin privileges required'}), 403

        return f(*args, **kwargs)
    return decorated 