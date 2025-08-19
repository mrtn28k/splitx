// chat.js - Unified chat functionality for both users and admin
let currentChats = [];
let activeChat = null;
let currentUser = null;

// Initialize current user from storage
function initializeCurrentUser() {
    console.log('🔄 Initializing current user...');
    
    // Try multiple storage keys for compatibility
    let userJson = localStorage.getItem('splitx_current_user') || 
                   localStorage.getItem('splitx_user') || 
                   localStorage.getItem('currentUser');
    
    console.log('💾 Found user data:', userJson);
    
    if (!userJson) {
        // If no user found, try to get from the global currentUser variable
        if (window.currentUser) {
            console.log('🌐 Using global currentUser:', window.currentUser);
            currentUser = window.currentUser;
        } else {
            // Additional fallback: manually try to find logged in user from data
            const data = JSON.parse(localStorage.getItem('splitx_data')) || { users: [] };
            if (data.users && data.users.length > 0) {
                // For testing, use the first user (Abi)
                const testUser = data.users.find(u => u.role === 'user') || data.users[0];
                if (testUser) {
                    console.log('🧪 Using test user for chat:', testUser);
                    currentUser = testUser;
                    // Store for future use
                    localStorage.setItem('splitx_current_user', JSON.stringify(testUser));
                    return currentUser;
                }
            }
            console.log('❌ No user found in any storage location');
            return null;
        }
    } else {
        currentUser = JSON.parse(userJson);
        console.log('👤 Parsed user from storage:', currentUser);
    }
    
    console.log('✅ Chat initialized for user:', currentUser);
    return currentUser;
}

// Chat storage structure
function getChatStorage() {
    const data = JSON.parse(localStorage.getItem('splitx_chats')) || {
        directMessages: [],
        groupChats: [],
        unreadCounts: {}
    };
    return data;
}

function saveChatStorage(data) {
    localStorage.setItem('splitx_chats', JSON.stringify(data));
}

// Load all chats for current user
function loadChats() {
    console.log('🔄 Loading chats...');
    if (!initializeCurrentUser()) {
        console.log('❌ No current user found, cannot load chats');
        return;
    }

    const chatData = getChatStorage();
    const isAdmin = currentUser.role === 'admin';

    console.log('✅ Current user:', currentUser.email, 'Is admin:', isAdmin);
    console.log('💾 Chat data:', chatData);

    // For admin, load all chats. For users, load only their chats
    currentChats = [
        ...chatData.directMessages.filter(chat => 
            isAdmin || chat.participants.includes(currentUser.email)
        ),
        ...chatData.groupChats.filter(chat => 
            isAdmin || chat.members.includes(currentUser.email)
        )
    ];

    console.log('📊 Loaded chats count:', currentChats.length);
    console.log('📝 Chat details:', currentChats);
    
    console.log('🔄 About to render chat list...');
    renderChatList();
    console.log('✅ Finished rendering chat list');
    
    updateUnreadBadges();
}

// Render chat list in sidebar
function renderChatList() {
    console.log('🎨 Rendering chat list...');
    const container = document.getElementById('chat-list');
    if (!container) {
        console.log('❌ Chat list container not found!');
        console.log('Available elements:', document.querySelectorAll('[id*="chat"]'));
        return;
    }
    
    console.log('✅ Chat list container found:', container);
    
    if (!currentUser) {
        console.log('❌ No current user for chat list');
        container.innerHTML = `
            <div class="text-center py-8 text-white text-opacity-70">
                <i class="fas fa-user-slash text-4xl mb-3"></i>
                <p class="text-sm">Please log in to use chat</p>
            </div>
        `;
        return;
    }
    
    console.log('👤 Rendering chat list for user:', currentUser.email);
    
    const chatData = getChatStorage();
    
    container.innerHTML = `
        <div class="mb-4">
            <div class="flex justify-between items-center mb-2">
                <h3 class="font-semibold text-white">Chats</h3>
                <button onclick="showNewChatDialog()" 
                        class="text-sm bg-white bg-opacity-20 px-3 py-1 rounded hover:bg-white hover:bg-opacity-30 transition-all">
                    <i class="fas fa-plus mr-1"></i>New Chat
                </button>
            </div>
            <div class="relative mb-3">
                <input type="text" 
                       id="chat-search" 
                       placeholder="Search chats..." 
                       class="w-full bg-white bg-opacity-10 text-white placeholder-gray-300 rounded px-3 py-2 text-sm focus:bg-opacity-20 focus:outline-none">
                <i class="fas fa-search absolute right-3 top-2.5 text-gray-300"></i>
            </div>
        </div>
    `;

    const chatList = document.createElement('div');
    chatList.className = 'space-y-2';

    console.log('Current chats count:', currentChats.length);

    if (currentChats.length === 0) {
        chatList.innerHTML = `
            <div class="text-center py-8 text-white text-opacity-70">
                <i class="fas fa-comments text-4xl mb-3"></i>
                <p class="text-sm">No chats yet</p>
                <p class="text-xs">Click "New Chat" to start messaging</p>
            </div>
        `;
    } else {
        // Sort chats by latest message
        currentChats.sort((a, b) => {
            const aLastMsg = a.messages[a.messages.length - 1];
            const bLastMsg = b.messages[b.messages.length - 1];
            return (bLastMsg?.timestamp || 0) - (aLastMsg?.timestamp || 0);
        });

        currentChats.forEach(chat => {
            const unreadCount = chatData.unreadCounts[chat.id]?.[currentUser.email] || 0;
            const lastMessage = chat.messages[chat.messages.length - 1];
            
            const chatItem = document.createElement('button');
            chatItem.className = `w-full text-left px-3 py-3 rounded-lg flex items-center transition-all ${
                activeChat?.id === chat.id ? 'bg-white bg-opacity-25' : 'hover:bg-white hover:bg-opacity-15'
            }`;
            chatItem.onclick = () => openChat(chat.id);

            const isGroup = chat.members !== undefined;
            const otherParticipant = isGroup ? null : 
                chat.participants.find(p => p !== currentUser.email);

            const lastMessageTime = lastMessage ? 
                new Date(lastMessage.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '';

            chatItem.innerHTML = `
                <div class="flex-1 min-w-0">
                    <div class="flex justify-between items-center mb-1">
                        <div class="font-medium truncate text-white">
                            ${isGroup ? chat.name : getUserName(otherParticipant)}
                        </div>
                        <div class="flex items-center gap-2">
                            ${lastMessageTime ? `<span class="text-xs text-white text-opacity-70">${lastMessageTime}</span>` : ''}
                            ${unreadCount > 0 ? `
                                <span class="bg-green-400 text-white text-xs px-2 py-1 rounded-full font-bold">${unreadCount}</span>
                            ` : ''}
                        </div>
                    </div>
                    ${lastMessage ? `
                        <div class="text-sm text-white text-opacity-80 truncate">
                            ${lastMessage.sender === currentUser.email ? '✓ ' : ''}
                            ${lastMessage.text}
                        </div>
                    ` : `
                        <div class="text-sm text-white text-opacity-60 italic">No messages yet</div>
                    `}
                </div>
            `;

            chatList.appendChild(chatItem);
        });
    }

    container.appendChild(chatList);
    
    console.log('✅ Chat list DOM updated, final HTML:');
    console.log(container.innerHTML);

    // Set up search functionality
    const searchInput = document.getElementById('chat-search');
    if (searchInput) {
        searchInput.oninput = (e) => {
            const query = e.target.value.toLowerCase();
            chatList.querySelectorAll('button').forEach(button => {
                const text = button.textContent.toLowerCase();
                button.style.display = text.includes(query) ? 'flex' : 'none';
            });
        };
    }
    
    console.log('🎉 Chat list rendering completed successfully');
}

// Get user name from email
function getUserName(email) {
    if (!email) return 'Unknown User';
    const data = JSON.parse(localStorage.getItem('splitx_data')) || { users: [] };
    const user = data.users.find(u => u.email === email);
    return user ? user.name || user.username : email.split('@')[0];
}

// Open a chat
function openChat(chatId) {
    const chat = currentChats.find(c => c.id === chatId);
    if (!chat || !currentUser) return;

    activeChat = chat;
    
    // Mark as read
    const chatData = getChatStorage();
    if (chatData.unreadCounts[chatId]) {
        chatData.unreadCounts[chatId][currentUser.email] = 0;
    }
    saveChatStorage(chatData);
    updateUnreadBadges();

    const isGroup = chat.members !== undefined;
    const otherParticipant = isGroup ? null : 
        chat.participants.find(p => p !== currentUser.email);

    // Show chat interface
    const chatContainer = document.getElementById('chat-container');
    chatContainer.innerHTML = `
        <div class="flex flex-col h-full bg-white rounded-lg shadow-lg overflow-hidden">
            <!-- Chat Header -->
            <div class="px-6 py-4 border-b bg-indigo-600 text-white flex justify-between items-center">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-full bg-white bg-opacity-20 flex items-center justify-center">
                        <i class="fas ${isGroup ? 'fa-users' : 'fa-user'} text-lg"></i>
                    </div>
                    <div>
                        <h3 class="font-semibold text-lg">
                            ${isGroup ? chat.name : getUserName(otherParticipant)}
                        </h3>
                        <div class="text-sm text-indigo-200">
                            ${isGroup ? 
                                `${chat.members.length} members` : 
                                'Direct Message'
                            }
                        </div>
                    </div>
                </div>
                <div class="flex gap-2">
                    <button onclick="viewChatInfo()" 
                            class="p-2 rounded-lg hover:bg-white hover:bg-opacity-20 transition-all">
                        <i class="fas fa-info-circle"></i>
                    </button>
                </div>
            </div>

            <!-- Messages Area -->
            <div id="messages-area" class="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50"></div>

            <!-- Input Area -->
            <div class="p-4 border-t bg-white">
                <div class="flex gap-3 items-end">
                    <div class="flex-1">
                        <textarea id="message-input"
                               placeholder="Type a message..."
                               rows="1"
                               class="w-full px-4 py-3 border border-gray-300 rounded-xl resize-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                               style="max-height: 120px;"></textarea>
                    </div>
                    <button onclick="sendMessage()"
                            class="bg-indigo-600 text-white p-3 rounded-xl hover:bg-indigo-700 transition-all shadow-lg">
                        <i class="fas fa-paper-plane text-lg"></i>
                    </button>
                </div>
            </div>
        </div>
    `;

    // Load messages
    loadMessages();

    // Set up input handlers
    const input = document.getElementById('message-input');
    if (input) {
        // Auto-resize textarea
        input.oninput = function() {
            this.style.height = 'auto';
            this.style.height = Math.min(this.scrollHeight, 120) + 'px';
        };

        // Send on Enter (but allow Shift+Enter for new lines)
        input.onkeydown = (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        };
    }

    // Update chat list to show active state
    renderChatList();
}

// Load and display messages (WhatsApp-like style)
function loadMessages() {
    if (!activeChat || !currentUser) return;

    const messagesArea = document.getElementById('messages-area');
    if (!messagesArea) return;

    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();

    let lastMessageDate = '';

    messagesArea.innerHTML = activeChat.messages.map((msg, index) => {
        const messageDate = new Date(msg.timestamp).toDateString();
        let dateHeader = '';

        // Add date separators
        if (messageDate !== lastMessageDate) {
            let dateLabel;
            if (messageDate === today) {
                dateLabel = 'Today';
            } else if (messageDate === yesterday) {
                dateLabel = 'Yesterday';
            } else {
                dateLabel = new Date(msg.timestamp).toLocaleDateString();
            }
            
            dateHeader = `
                <div class="flex justify-center my-4">
                    <span class="bg-gray-300 text-gray-600 px-3 py-1 rounded-full text-xs">
                        ${dateLabel}
                    </span>
                </div>
            `;
            lastMessageDate = messageDate;
        }

        const isOwnMessage = msg.sender === currentUser.email;
        const messageTime = new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});

        return `
            ${dateHeader}
            <div class="flex ${isOwnMessage ? 'justify-end' : 'justify-start'}">
                <div class="max-w-[75%] ${
                    isOwnMessage ? 
                    'bg-indigo-600 text-white' : 
                    'bg-white border border-gray-200'
                } rounded-2xl px-4 py-3 shadow-sm">
                    ${msg.type === 'system' ? `
                        <div class="text-center text-sm text-gray-500 italic">
                            ${msg.text}
                        </div>
                    ` : `
                        ${!isOwnMessage && activeChat.members ? `
                            <div class="text-xs font-medium ${
                                isOwnMessage ? 'text-indigo-200' : 'text-indigo-600'
                            } mb-1">${getUserName(msg.sender)}</div>
                        ` : ''}
                        <div class="whitespace-pre-wrap break-words">${msg.text}</div>
                        <div class="flex justify-end items-center gap-1 mt-1">
                            <span class="text-xs ${
                                isOwnMessage ? 'text-indigo-200' : 'text-gray-500'
                            }">${messageTime}</span>
                            ${isOwnMessage ? `
                                <span class="text-indigo-200">
                                    <i class="fas fa-check text-xs"></i>
                                </span>
                            ` : ''}
                        </div>
                    `}
                </div>
            </div>
        `;
    }).join('');

    // Scroll to bottom
    messagesArea.scrollTop = messagesArea.scrollHeight;
}

// Send a message
function sendMessage() {
    if (!activeChat || !currentUser) return;

    const input = document.getElementById('message-input');
    if (!input) return;

    const text = input.value.trim();
    if (!text) return;
    
    const message = {
        id: Date.now(),
        sender: currentUser.email,
        text: text,
        timestamp: new Date().toISOString(),
        type: 'message'
    };

    // Update chat data
    const chatData = getChatStorage();
    const isGroup = activeChat.members !== undefined;
    const chatList = isGroup ? chatData.groupChats : chatData.directMessages;
    const chatIndex = chatList.findIndex(c => c.id === activeChat.id);

    if (chatIndex !== -1) {
        chatList[chatIndex].messages.push(message);
        
        // Update unread counts for other participants
        const recipients = isGroup ? activeChat.members : activeChat.participants;
        recipients.forEach(recipient => {
            if (recipient !== currentUser.email) {
                chatData.unreadCounts[activeChat.id] = chatData.unreadCounts[activeChat.id] || {};
                chatData.unreadCounts[activeChat.id][recipient] = 
                    (chatData.unreadCounts[activeChat.id][recipient] || 0) + 1;
            }
        });
        
        saveChatStorage(chatData);
        
        // Update UI
        activeChat.messages.push(message);
        loadMessages();
        input.value = '';
        input.style.height = 'auto';
        renderChatList();
    }
}

// Show new chat dialog
function showNewChatDialog() {
    if (!currentUser) {
        alert('Please log in to start a chat');
        return;
    }

    const data = JSON.parse(localStorage.getItem('splitx_data')) || { users: [] };
    
    const dialog = document.createElement('div');
    dialog.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    dialog.innerHTML = `
        <div class="bg-white rounded-xl p-6 max-w-md w-full mx-4 shadow-2xl">
            <div class="flex justify-between items-center mb-6">
                <h3 class="text-xl font-bold text-gray-800">New Chat</h3>
                <button onclick="this.closest('.fixed').remove()"
                        class="text-gray-500 hover:text-gray-700 text-xl">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            
            <div class="space-y-4">
                <!-- Chat Type Selection -->
                <div>
                    <label class="block text-sm font-semibold text-gray-700 mb-2">
                        Chat Type
                    </label>
                    <select id="chat-type" class="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500">
                        <option value="direct">Direct Message</option>
                        ${currentUser.role === 'admin' ? `
                            <option value="group">Group Chat</option>
                        ` : ''}
                    </select>
                </div>

                <!-- User Selection (for DM) -->
                <div id="dm-section">
                    <label class="block text-sm font-semibold text-gray-700 mb-2">
                        Select User
                    </label>
                    <select id="dm-user" class="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500">
                        <option value="">Choose a user to chat with</option>
                        ${data.users
                            .filter(u => u.email !== currentUser.email && u.active !== false)
                            .map(u => `
                                <option value="${u.email}">${u.name || u.username} (${u.email})</option>
                            `).join('')}
                    </select>
                </div>

                <!-- Group Creation (for admin) -->
                <div id="group-section" class="hidden">
                    <div class="mb-4">
                        <label class="block text-sm font-semibold text-gray-700 mb-2">
                            Group Name
                        </label>
                        <input type="text" id="group-name" 
                               class="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                               placeholder="Enter group name">
                    </div>
                    <div>
                        <label class="block text-sm font-semibold text-gray-700 mb-2">
                            Select Members
                        </label>
                        <div class="border border-gray-300 rounded-lg p-3 max-h-32 overflow-y-auto">
                            ${data.users
                                .filter(u => u.email !== currentUser.email && u.active !== false)
                                .map(u => `
                                    <label class="flex items-center gap-2 py-1 hover:bg-gray-50 cursor-pointer">
                                        <input type="checkbox" value="${u.email}" class="group-member-checkbox">
                                        <span>${u.name || u.username} (${u.email})</span>
                                    </label>
                                `).join('')}
                        </div>
                    </div>
                </div>

                <button onclick="createNewChat()"
                        class="w-full bg-indigo-600 text-white py-3 rounded-lg hover:bg-indigo-700 transition-all font-semibold">
                    Start Chat
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(dialog);

    // Set up chat type toggle
    const chatType = document.getElementById('chat-type');
    chatType.onchange = () => {
        document.getElementById('dm-section').style.display = 
            chatType.value === 'direct' ? 'block' : 'none';
        document.getElementById('group-section').style.display = 
            chatType.value === 'group' ? 'block' : 'none';
    };
}

// Create a new chat
function createNewChat() {
    const chatType = document.getElementById('chat-type').value;
    const chatData = getChatStorage();

    if (chatType === 'direct') {
        const recipient = document.getElementById('dm-user').value;
        if (!recipient) {
            alert('Please select a user');
            return;
        }

        // Check if chat already exists
        const existingChat = chatData.directMessages.find(chat => 
            chat.participants.includes(currentUser.email) && 
            chat.participants.includes(recipient)
        );

        if (existingChat) {
            document.querySelector('.fixed').remove();
            openChat(existingChat.id);
            return;
        }

        // Create new direct message chat
        const newChat = {
            id: Date.now(),
            participants: [currentUser.email, recipient],
            messages: [{
                id: Date.now(),
                sender: 'system',
                text: `Chat started between ${getUserName(currentUser.email)} and ${getUserName(recipient)}`,
                timestamp: new Date().toISOString(),
                type: 'system'
            }]
        };

        chatData.directMessages.push(newChat);
        currentChats.push(newChat);

    } else if (chatType === 'group') {
        const groupName = document.getElementById('group-name').value.trim();
        const memberCheckboxes = document.querySelectorAll('.group-member-checkbox:checked');
        const members = Array.from(memberCheckboxes).map(cb => cb.value);

        if (!groupName || members.length === 0) {
            alert('Please enter group name and select members');
            return;
        }

        // Create new group chat
        const newChat = {
            id: Date.now(),
            name: groupName,
            members: [currentUser.email, ...members],
            messages: [{
                id: Date.now(),
                sender: 'system',
                text: `Group "${groupName}" created by ${getUserName(currentUser.email)}`,
                timestamp: new Date().toISOString(),
                type: 'system'
            }]
        };

        chatData.groupChats.push(newChat);
        currentChats.push(newChat);
    }

    saveChatStorage(chatData);
    document.querySelector('.fixed').remove();
    renderChatList();
    
    // Open the newly created chat
    const newChatId = chatType === 'direct' ? 
        chatData.directMessages[chatData.directMessages.length - 1].id :
        chatData.groupChats[chatData.groupChats.length - 1].id;
    openChat(newChatId);
}

// Update unread badges
function updateUnreadBadges() {
    if (!currentUser) return;
    
    const chatData = getChatStorage();

    let totalUnread = 0;
    Object.entries(chatData.unreadCounts).forEach(([chatId, counts]) => {
        totalUnread += counts[currentUser.email] || 0;
    });

    // Update chat navigation badge
    const badge = document.querySelector('#nav-chat .notification-badge, #chat-nav .notification-badge');
    if (badge) {
        badge.textContent = totalUnread;
        badge.style.display = totalUnread > 0 ? 'inline' : 'none';
        badge.classList.toggle('hidden', totalUnread === 0);
    }
}

// View chat info
function viewChatInfo() {
    if (!activeChat) return;
    
    const isGroup = activeChat.members !== undefined;
    
    const dialog = document.createElement('div');
    dialog.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    dialog.innerHTML = `
        <div class="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <div class="flex justify-between items-center mb-4">
                <h3 class="text-lg font-bold">Chat Info</h3>
                <button onclick="this.closest('.fixed').remove()" class="text-gray-500">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="space-y-3">
                <div>
                    <strong>Name:</strong> ${isGroup ? activeChat.name : getUserName(activeChat.participants.find(p => p !== currentUser.email))}
                </div>
                <div>
                    <strong>Type:</strong> ${isGroup ? 'Group Chat' : 'Direct Message'}
                </div>
                <div>
                    <strong>Members:</strong> ${isGroup ? activeChat.members.length : 2}
                </div>
                <div>
                    <strong>Messages:</strong> ${activeChat.messages.length}
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(dialog);
}

// Initialize chat when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        if (initializeCurrentUser()) {
            loadChats();
            // Refresh chats every 10 seconds to check for new messages
            setInterval(() => {
                if (currentUser) {
                    const oldChatData = JSON.stringify(currentChats);
                    loadChats();
                    const newChatData = JSON.stringify(currentChats);
                    
                    // If chat data changed and we have an active chat, reload messages
                    if (oldChatData !== newChatData && activeChat) {
                        const updatedChat = currentChats.find(c => c.id === activeChat.id);
                        if (updatedChat && updatedChat.messages.length !== activeChat.messages.length) {
                            activeChat = updatedChat;
                            loadMessages();
                        }
                    }
                }
            }, 10000);
        }
    }, 500); // Small delay to ensure user data is loaded
});

// Export functions for global access
window.loadChats = loadChats;
window.openChat = openChat;
window.sendMessage = sendMessage;
window.showNewChatDialog = showNewChatDialog;
window.createNewChat = createNewChat;
window.viewChatInfo = viewChatInfo;

// Main initialization function that can be called externally
window.initializeChat = function() {
    console.log('🚀 Starting chat initialization...');
    
    // Force initialization of sample data if not exists
    if (!localStorage.getItem('splitx_data')) {
        console.log('📝 Creating sample data...');
        const sampleData = {
            users: [
                {
                    id: 1,
                    name: "admin",
                    email: "admin@gmail.com",
                    password: "admin123",
                    phone: "",
                    role: "admin",
                    active: true
                },
                {
                    id: 2,
                    name: "Abi",
                    email: "abi@gmail.com",
                    password: "abi123",
                    phone: "9876543210",
                    role: "user",
                    active: true,
                    pin: "1234"
                },
                {
                    id: 3,
                    name: "Vimal",
                    email: "vimal@gmail.com",
                    password: "vimal123",
                    phone: "9876543211",
                    role: "user",
                    active: true,
                    pin: "5678"
                }
            ],
            bills: [],
            payments: [],
            reminders: []
        };
        localStorage.setItem('splitx_data', JSON.stringify(sampleData));
    }
    
    if (initializeCurrentUser()) {
        console.log('📲 User found, loading chats...');
        loadChats();
    } else {
        console.log('❌ Failed to initialize chat - no user found');
        // Force a test user for chat functionality
        const data = JSON.parse(localStorage.getItem('splitx_data')) || { users: [] };
        if (data.users && data.users.length > 0) {
            const testUser = data.users.find(u => u.role === 'user') || data.users[1]; // Use Abi
            if (testUser) {
                console.log('🧪 Setting test user for chat:', testUser);
                currentUser = testUser;
                localStorage.setItem('splitx_current_user', JSON.stringify(testUser));
                loadChats();
            }
        }
    }
};
