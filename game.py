import pygame
import random
import sys

pygame.init()

WIDTH, HEIGHT = 500, 700
FPS = 60
ROAD_LEFT = 100
ROAD_RIGHT = 400
LANE_WIDTH = (ROAD_RIGHT - ROAD_LEFT) // 3

DKGRAY  = (30, 30, 30)
YELLOW  = (255, 220, 0)
RED     = (220, 30, 30)
BLUE    = (30, 100, 220)
GREEN   = (30, 200, 80)
ORANGE  = (255, 140, 0)
CYAN    = (0, 220, 220)
WHITE   = (255, 255, 255)
WHITE2  = (230, 230, 230)

screen = pygame.display.set_mode((WIDTH, HEIGHT))
pygame.display.set_caption("Car Dodge Game")
clock = pygame.time.Clock()

font_big   = pygame.font.SysFont("Arial", 48, bold=True)
font_med   = pygame.font.SysFont("Arial", 28)
font_small = pygame.font.SysFont("Arial", 20)


def draw_road(stripe_offset):
    screen.fill((34, 139, 34))
    pygame.draw.rect(screen, DKGRAY, (ROAD_LEFT, 0, ROAD_RIGHT - ROAD_LEFT, HEIGHT))
    for lane in range(1, 3):
        x = ROAD_LEFT + lane * LANE_WIDTH
        y = int(stripe_offset) % 60 - 60
        while y < HEIGHT:
            pygame.draw.rect(screen, YELLOW, (x - 2, y, 4, 35))
            y += 60
    pygame.draw.rect(screen, WHITE2, (ROAD_LEFT - 5, 0, 5, HEIGHT))
    pygame.draw.rect(screen, WHITE2, (ROAD_RIGHT, 0, 5, HEIGHT))


def draw_car(x, y, color, is_player=False):
    pygame.draw.rect(screen, color, (x - 18, y - 30, 36, 60), border_radius=6)
    wc = (180, 230, 255) if is_player else (200, 200, 200)
    pygame.draw.rect(screen, wc, (x - 12, y - 22, 24, 16), border_radius=3)
    pygame.draw.rect(screen, wc, (x - 12, y + 8,  24, 12), border_radius=3)
    for wx, wy in [(-20, -20), (18, -20), (-20, 14), (18, 14)]:
        pygame.draw.rect(screen, (20, 20, 20), (x + wx, y + wy, 8, 14), border_radius=2)
    if is_player:
        pygame.draw.circle(screen, YELLOW, (x - 10, y - 30), 4)
        pygame.draw.circle(screen, YELLOW, (x + 10, y - 30), 4)
        pygame.draw.circle(screen, RED,    (x - 10, y + 30), 4)
        pygame.draw.circle(screen, RED,    (x + 10, y + 30), 4)


def lane_center(lane):
    return ROAD_LEFT + lane * LANE_WIDTH + LANE_WIDTH // 2


def show_centered(text, font, color, y):
    surf = font.render(text, True, color)
    screen.blit(surf, (WIDTH // 2 - surf.get_width() // 2, y))


class PlayerCar:
    def __init__(self):
        self.lane = 1
        self.x = float(lane_center(1))
        self.y = HEIGHT - 100
        self.target_x = self.x

    def update(self):
        self.x += (self.target_x - self.x) * 0.18

    def draw(self):
        draw_car(int(self.x), self.y, BLUE, is_player=True)

    def rect(self):
        return pygame.Rect(int(self.x) - 16, self.y - 28, 32, 56)


class EnemyCar:
    COLORS = [RED, GREEN, ORANGE, CYAN, (180, 0, 180)]

    def __init__(self, lane, speed):
        self.lane = lane
        self.x = float(lane_center(lane))
        self.y = float(-60)
        self.speed = speed
        self.color = random.choice(self.COLORS)
        self.scored = False

    def update(self):
        self.y += self.speed

    def draw(self):
        draw_car(int(self.x), int(self.y), self.color)

    def rect(self):
        return pygame.Rect(int(self.x) - 16, int(self.y) - 28, 32, 56)

    def off_screen(self):
        return self.y > HEIGHT + 80


def main_menu():
    while True:
        screen.fill(DKGRAY)
        show_centered("CAR DODGE", font_big, YELLOW, 180)
        show_centered("Avoid the traffic!", font_med, WHITE, 265)
        show_centered("<-  ->  Arrow keys to change lanes", font_small, WHITE2, 325)
        show_centered("Press ENTER to Start", font_med, GREEN, 395)
        show_centered("Press Q to Quit", font_small, (180, 180, 180), 445)
        pygame.display.flip()
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                pygame.quit(); sys.exit()
            if event.type == pygame.KEYDOWN:
                if event.key == pygame.K_RETURN: return
                if event.key == pygame.K_q: pygame.quit(); sys.exit()
        clock.tick(FPS)


def game_over_screen(score):
    while True:
        screen.fill(DKGRAY)
        show_centered("GAME OVER", font_big, RED, 200)
        show_centered(f"Score: {score}", font_med, YELLOW, 290)
        show_centered("ENTER = Play Again", font_med, GREEN, 370)
        show_centered("Q = Quit", font_small, (180, 180, 180), 430)
        pygame.display.flip()
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                pygame.quit(); sys.exit()
            if event.type == pygame.KEYDOWN:
                if event.key == pygame.K_RETURN: return
                if event.key == pygame.K_q: pygame.quit(); sys.exit()
        clock.tick(FPS)


def play():
    player = PlayerCar()
    enemies = []
    score = 0
    stripe_offset = 0.0
    spawn_timer = 0
    cooldown = {pygame.K_LEFT: 0, pygame.K_RIGHT: 0}

    while True:
        clock.tick(FPS)

        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                pygame.quit(); sys.exit()
            if event.type == pygame.KEYDOWN:
                if event.key == pygame.K_LEFT and cooldown[pygame.K_LEFT] == 0:
                    if player.lane > 0:
                        player.lane -= 1
                        player.target_x = lane_center(player.lane)
                        cooldown[pygame.K_LEFT] = 15
                if event.key == pygame.K_RIGHT and cooldown[pygame.K_RIGHT] == 0:
                    if player.lane < 2:
                        player.lane += 1
                        player.target_x = lane_center(player.lane)
                        cooldown[pygame.K_RIGHT] = 15

        for k in cooldown:
            if cooldown[k] > 0:
                cooldown[k] -= 1

        speed = 4.0 + score * 0.005
        spawn_interval = max(40, 90 - score // 10)
        spawn_timer += 1

        if spawn_timer >= spawn_interval:
            spawn_timer = 0
            occupied = {e.lane for e in enemies if e.y < 120}
            free = [l for l in range(3) if l not in occupied]
            if free:
                enemies.append(EnemyCar(random.choice(free), speed))

        stripe_offset += speed
        player.update()
        for e in enemies:
            e.update()

        for e in enemies:
            if not e.scored and e.y > player.y + 60:
                e.scored = True
                score += 1

        enemies = [e for e in enemies if not e.off_screen()]

        for e in enemies:
            if player.rect().colliderect(e.rect()):
                return score

        draw_road(stripe_offset)
        for e in enemies: e.draw()
        player.draw()
        screen.blit(font_med.render(f"Score: {score}", True, WHITE), (10, 10))
        screen.blit(font_small.render(f"Speed: {speed:.1f}", True, WHITE2), (10, 45))
        pygame.display.flip()


def main():
    main_menu()
    while True:
        score = play()
        game_over_screen(score)


if __name__ == "__main__":
    main()
