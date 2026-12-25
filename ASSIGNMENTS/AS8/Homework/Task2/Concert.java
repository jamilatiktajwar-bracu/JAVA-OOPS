public class Concert {
    public static int totalTicketsSold = 0;
    public String venue;
    public String showtime;
    public String[] artists = new String[5];
    public int artistCount = 0;
    public int ticketsSold = 0;

    public Concert(String venue, String showtime) {
        this.venue = venue;
        this.showtime = showtime;
    }

    // Artist add kora (maximum 5 jon)
    public void addArtist(String artist) {
        if (artistCount < artists.length) {
            artists[artistCount] = artist;
            artistCount++;
        }
    }

    public void buyTicket(String zone, int quantity) {
        int price = 0;
        if (zone.equals("A")) {
            price = 500;
        } else if (zone.equals("B")) {
            price = 1000;
        } else if (zone.equals("VIP")) {
            price = 2000;
        }
        ticketsSold += quantity;
        totalTicketsSold += quantity;
        System.out.println("Total price: " + (price * quantity));
    }

    public void buyTicket(String zone) {
        buyTicket(zone, 1);
    }

    public void showDetails() {
        System.out.println("Venue: " + venue);
        System.out.println("Showtime: " + showtime);
        System.out.println("Artist:");
        for (int i = 0; i < artistCount; i++) {
            System.out.println("-" + artists[i]);
        }
        System.out.println("Tickets sold in this concert: " + ticketsSold);
    }

    public static void showTotalTicketsSold() {
        System.out.println("Total tickets sold (all venues): " + totalTicketsSold);
    }
}
