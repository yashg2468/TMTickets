document.addEventListener('DOMContentLoaded', function() {
    checkLogin();
    loadWallet();
    document.getElementById('logoutLink').addEventListener('click', logout);
});

function checkLogin() {
    const loggedIn = localStorage.getItem('logged-in') === 'true';
    if (!loggedIn) {
        alert('Please login first');
        window.location.href = 'login.html';
    }
}

function logout() {
    localStorage.clear();
    //alert('Logged out successfully');
    window.location.href = 'index.html';
}

async function loadWallet() {
    const username = localStorage.getItem('user-username');
    
    try {
        const balanceResponse = await fetch(`/yygupta_CSCI201_Assignment3/wallet?username=${encodeURIComponent(username)}&type=balance`);
        const balanceData = await balanceResponse.json();
        
        const portfolioResponse = await fetch(`/yygupta_CSCI201_Assignment3/wallet?username=${encodeURIComponent(username)}&type=portfolio`);
        const portfolio = await portfolioResponse.json();
        
        displayWallet(balanceData.cashBalance, portfolio);
    } catch (error) {
        console.error('Error loading wallet:', error);
        alert('Failed to load wallet');
    }
}

async function displayWallet(cashBalance, portfolio) {
    document.getElementById('cashBalance').textContent = cashBalance.toFixed(2);
    
    const container = document.getElementById('portfolioContainer');
    const emptyMessage = document.getElementById('emptyMessage');
    
    if (!portfolio || portfolio.length === 0) {
        container.style.display = 'none';
        emptyMessage.style.display = 'block';
        document.getElementById('totalValue').textContent = cashBalance.toFixed(2);
        alert('You have nothing in your wallet!');  // ADD THIS LINE
        return;
    }
    
    container.style.display = 'flex';
    emptyMessage.style.display = 'none';
    container.innerHTML = '';
    
    let totalPortfolioValue = 0;
    
    for (const holding of portfolio) {
        const eventDetails = await fetchEventDetails(holding.eventId);
        const currentPrice = eventDetails.price.max !== -1 ? eventDetails.price.max : 0;
        const minPrice = eventDetails.price.min !== -1 ? eventDetails.price.min : 0;
        const priceChange = currentPrice - minPrice;
        const marketValue = currentPrice * holding.quantity;
        const avgCost = holding.totalCost / holding.quantity;
        const venue = eventDetails.event.venue || 'Unknown Venue';  // GET VENUE
        
        totalPortfolioValue += holding.totalCost;
        
        const card = document.createElement('div');
        card.className = 'portfolio-card';
        card.innerHTML = `
            <h3>${holding.eventName} : ${venue}</h3>
            
            <table class="stats-table">
                <tr>
                    <td>Quantity:</td>
                    <td>${holding.quantity}</td>
                    <td>Change:</td>
					<td>${priceChange.toFixed(2)}</td>
                </tr>
                <tr>
                    <td>Avg. Cost:</td>
                    <td>${avgCost.toFixed(2)}</td>
                    <td>Current Price:</td>
                    <td>${currentPrice.toFixed(2)}</td>
                </tr>
                <tr>
                    <td>Total Cost:</td>
                    <td>${holding.totalCost.toFixed(2)}</td>
                    <td>Market Value:</td>
                    <td>${marketValue.toFixed(2)}</td>
                </tr>
            </table>
            
            <div class="trade-controls">
                <div class="quantity-section">
                    <label>Quantity:</label>
                    <input type="number" class="quantity-input" min="1" data-event-id="${holding.eventId}">
                </div>
                
                <div class="radio-group">
                    <label>
                        <input type="radio" name="action-${holding.eventId}" value="buy" checked>
                        BUY
                    </label>
                    <label>
                        <input type="radio" name="action-${holding.eventId}" value="sell">
                        SELL
                    </label>
                </div>
                
                <button class="btn-submit" data-event-id="${holding.eventId}" data-event-name="${holding.eventName}" data-min-price="${minPrice}" data-max-price="${currentPrice}" data-quantity="${holding.quantity}">Submit</button>
            </div>
        `;
        
        card.querySelector('.btn-submit').addEventListener('click', handleTrade);
        container.appendChild(card);
    }
    
    const totalValue = cashBalance + totalPortfolioValue;
    document.getElementById('totalValue').textContent = totalValue.toFixed(2);
}


async function fetchEventDetails(eventId) {
    try {
        const url = `https://us-central1-quixotic-dynamo-165616.cloudfunctions.net/getEvents/eventDetail/${eventId}`;
        const response = await fetch(url);
        return await response.json();
    } catch (error) {
        console.error('Error fetching event details:', error);
        return { price: { min: -1, max: -1 } };
    }
}

async function handleTrade(event) {
    const button = event.target;
    const eventId = button.dataset.eventId;
    const eventName = button.dataset.eventName;
    const minPrice = parseFloat(button.dataset.minPrice);
    const maxPrice = parseFloat(button.dataset.maxPrice);
    const currentQuantity = parseInt(button.dataset.quantity);
    
    const quantityInput = button.parentElement.querySelector('.quantity-input');
    const quantity = parseInt(quantityInput.value);
    
    const action = button.parentElement.querySelector(`input[name="action-${eventId}"]:checked`).value;
    
    if (!quantity || quantity < 1) {
        alert('FAILED: transaction not possible');
        return;
    }
    
    if (action === 'sell' && quantity > currentQuantity) {
        alert('FAILED: transaction not possible');
        return;
    }
    
    const username = localStorage.getItem('user-username');
    const price = action === 'buy' ? minPrice : maxPrice;
    
    try {
        const payload = {
            username: username,
            eventId: eventId,
            eventName: eventName,
            action: action,
            quantity: quantity,
            price: price
        };
        
        const response = await fetch('/yygupta_CSCI201_Assignment3/trade', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        
        const result = await response.json();
        
        if (result.success) {
            const actionText = action === 'buy' ? 'Bought' : 'Sold';
            alert(`${actionText} ${quantity} ${eventName} tickets`);
            quantityInput.value = '';
            loadWallet();
        } else {
            alert('FAILED: transaction not possible');
        }
    } catch (error) {
        console.error('Error executing trade:', error);
        alert('FAILED: transaction not possible');
    }
}
