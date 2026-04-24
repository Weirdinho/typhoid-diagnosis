// Get all user data in a structured way
export function getCurrentUser() {
    const role = localStorage.getItem('role');
    
    return {
        token: localStorage.getItem('token'),
        userId: localStorage.getItem('userId'),
        role: role,
        profileId: localStorage.getItem(`${role}Id`), // patientId, doctorId, or adminId
        fullId: function() {
            return this.profileId || this.userId;
        }
    };
}

// Clear all user-related data
export function clearUserData() {
    const role = localStorage.getItem('role');
    
    // Remove all possible IDs
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    localStorage.removeItem('role');
    localStorage.removeItem('patientId');
    localStorage.removeItem('doctorId');
    localStorage.removeItem('adminId');
}